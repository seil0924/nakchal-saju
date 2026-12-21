import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {POST as preview} from '../../app/api/payment/strategy-quote/route';
import {POST as prepare} from '../../app/api/payment/prepare/route';
import {buyerKey,buyerKeyFromCookie} from '../buyer';
import {requireUser} from '../supabase/server';
import {confirmOrder,createOrder,saveReport,unlockLevel,purchasesOf} from '../store';
import {quoteFor} from '../strategy-price';
import type {ReportInput} from '../report';

vi.mock('../supabase/server',()=>({requireUser:vi.fn()}));
vi.mock('../buyer',async original=>({...await original<typeof import('../buyer')>(),buyerKeyFromCookie:vi.fn()}));
const profile:ReportInput={birth:'1976-05-06',time:'16:15',city:'울산',gender:'F',name:'시연'};
const bundle={...profile,partner:'1971-06-11',cat:'strategy'};
const parts=['daepyo','annual','duo'];
const amounts=[3900,9900,3900];
const receipts=parts.map((cat,i)=>({input:{...profile,cat,...(cat==='duo'?{partner:bundle.partner}:{})},amount:amounts[i]}));
describe('종합의 단품 차감액',()=>{
  it.each([14900,11000,5000,1100,11000,7100,1100,0].map((price,i)=>[i,price]))('구성 조합 %i의 잔액은 %i원', (mask,price)=>{
    const selected=receipts.filter((_,i)=>mask&(1<<i));
    const q=quoteFor(bundle,[...selected,...selected]);
    expect(q.price).toBe(price);
    expect(q.credit+price).toBe(14900);
    expect(q.parts).toHaveLength(selected.length);
  });
  it('동업자가 바뀌면 대표·연간만, 생년월일·달력·시간·성별·출생지·본인이 다르면 차감하지 않는다',()=>{
    expect(quoteFor({...bundle,partner:'1971-06-10'},receipts).price).toBe(1100);
    for(const delta of [{name:'다른 대표'},{birth:'1976-05-05'},{time:null},{city:'서울'},{gender:'M' as const},{cal:'lunar' as const}]){
      expect(quoteFor({...bundle,...delta},receipts).credit).toBe(0);
    }
    expect(quoteFor({...bundle,name:undefined,gender:undefined},receipts).price).toBe(0);
  });
  it('동일 금액의 신년운세는 제외하고 개별 판매가와 실결제액 중 작은 금액만 적용한다',()=>{
    expect(quoteFor(bundle,[{input:{...profile,cat:'newyear'},amount:9900},{input:bundle,amount:14900},
      {...receipts[0],amount:2500},{...receipts[2],amount:8000},{...receipts[1],amount:-1}]).credit).toBe(6400);
  });
});

let serial=0;
const details=()=>({buyerName:'사례'+serial,buyerPhone:'01000000117',agree:true});
const key=()=>buyerKey(details().buyerName,details().buyerPhone);
const req=(body:object)=>new Request('http://localhost/api',{method:'POST',body:JSON.stringify(body)});
async function paid(i:number,account?:string){
  const {id}=await saveReport(receipts[i].input,account);
  const o=await createOrder(id,amounts[i],2,account,parts[i],{key:key(),name:details().buyerName,phone:details().buyerPhone});
  return confirmOrder(o.paymentId,o.amount);
}
beforeEach(()=>{
  serial++;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');
  vi.mocked(requireUser).mockResolvedValue(null);
  vi.mocked(buyerKeyFromCookie).mockReturnValue(null);
});
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
describe('서버의 주문가 검증',()=>{
  it('이름·전화번호만으로 차감하지 않고, 소유 확인 후에도 새로 조회한 주문가가 다르면 결제를 막는다',async()=>{
    await paid(1);
    const {id,token}=await saveReport(bundle);
    const body={reportId:id,t:token,sku:'full',...details()};
    expect((await preview(req({...body,t:'wrong'}))).status).toBe(403);
    expect((await (await preview(req(body))).json()).price).toBe(14900);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(key());
    const q=await preview(req(body));
    expect(q.headers.get('Cache-Control')).toContain('no-store');
    expect(await q.json()).toEqual({price:5000,credit:9900,parts:[{cat:'annual',amount:9900}]});
    for(const override of [{strategyAmount:0},{strategyAmount:14900},{strategyAmount:5000,buyerName:'다른 사람'}]){
      expect((await prepare(req({...body,...override}))).status).toBe(409);
    }
    expect(await unlockLevel(id)).toBe(0);
    const result=await prepare(req({...body,amount:1,strategyAmount:5000}));
    const order=await result.json();
    expect(order.amount).toBe(5000);
    expect(await confirmOrder(order.paymentId,1)).toBeNull();
    expect(await unlockLevel(id)).toBe(0);
    expect(await confirmOrder(order.paymentId,5000)).toMatchObject({status:'paid'});
    expect(await unlockLevel(id)).toBe(2);
  });
  it('세 가지를 산 회원이 명시적으로 0원을 확인하면 카드 없이 열리고 구매 기록에 남는다',async()=>{
    const user='bundle-member-'+serial;
    for(let i=0;i<3;i++)await paid(i,user);
    const {id,token}=await saveReport(bundle,user);
    const body={reportId:id,t:token,...details()};
    expect((await preview(req(body))).status).toBe(403);
    vi.mocked(requireUser).mockResolvedValue({id:user} as any);
    expect((await prepare(req(body))).status).toBe(409);
    expect(await unlockLevel(id)).toBe(0);
    const resp=await prepare(req({...body,strategyAmount:0}));
    expect(await resp.json()).toEqual({amount:0,unlocked:true,sku:'full'});
    expect(await unlockLevel(id)).toBe(2);
    expect((await prepare(req({...body,strategyAmount:0}))).status).toBe(409);
    expect((await purchasesOf(key())).filter(r=>r.amount===0)).toHaveLength(1);
  });
});
