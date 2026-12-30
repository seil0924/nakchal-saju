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
  it.each([12900,9000,3000,0,9000,5100,0,0].map((price,i)=>[i,price]))('구성 조합 %i의 잔액은 %i원', (mask,price)=>{
    const selected=receipts.filter((_,i)=>mask&(1<<i));
    const q=quoteFor(bundle,[...selected,...selected]);
    expect(q.price).toBe(price);
    expect(q.credit+price).toBe(12900);
    expect(q.parts.reduce((total,p)=>total+p.amount,0)).toBe(q.credit);
  });
  it('동업자가 바뀌면 대표·연간만, 생년월일·달력·시간·성별·출생지·본인이 다르면 차감하지 않는다',()=>{
    expect(quoteFor({...bundle,partner:'1971-06-10'},receipts).price).toBe(0);
    for(const delta of [{name:'다른 대표'},{birth:'1976-05-05'},{time:null},{city:'서울'},{gender:'M' as const},{cal:'lunar' as const}]){
      expect(quoteFor({...bundle,...delta},receipts).credit).toBe(0);
    }
    expect(quoteFor({...bundle,name:undefined,gender:undefined},receipts).price).toBe(0);
  });
  it('과거 신년 구매는 연간으로 반영하고 같은 상대의 종합을 이미 샀다면 추가 비용이 없다',()=>{
    expect(quoteFor(bundle,[{input:{...profile,cat:'newyear'},amount:9900},{input:bundle,amount:14900},
      {...receipts[0],amount:2500},{...receipts[2],amount:8000},{...receipts[1],amount:-1}]).credit).toBe(12900);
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
  it('구매한 대표 사주에서 같은 대표의 1인 세트 차액만 읽고 결제나 열람권을 변경하지 않는다',async()=>{
    const report=await saveReport({...profile,cat:'daepyo',catalogVersion:2});
    const form={reportId:report.id,t:report.token,cat:'strategy',soloUpgrade:true};
    expect((await preview(req(form))).status).toBe(403);
    const order=await createOrder(report.id,4900,2,null,'대표 사주 10년',{key:key(),name:details().buyerName,phone:details().buyerPhone});
    await confirmOrder(order.paymentId,4900);
    expect((await (await preview(req({...form,...details()}))).json()).credit).toBe(0);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(key());
    expect((await preview(req({...form,t:'wrong'}))).status).toBe(403);
    expect((await preview(req({...form,soloUpgrade:false}))).status).toBe(409);
    const response=await preview(req(form));
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(await response.json()).toEqual({name:'대표 세트 1인',base:9900,price:5000,credit:4900,parts:[{cat:'daepyo',amount:4900}]});
    expect(await purchasesOf(key())).toHaveLength(1);
    expect(await unlockLevel(report.id)).toBe(2);
    await paid(1);
    expect(await (await preview(req(form))).json()).toMatchObject({price:0,credit:9900});
  });
  it('이름·전화번호만으로 차감하지 않고, 소유 확인 후에도 새로 조회한 주문가가 다르면 결제를 막는다',async()=>{
    await paid(1);
    const {id,token}=await saveReport(bundle);
    const body={reportId:id,t:token,sku:'full',...details()};
    expect((await preview(req({...body,t:'wrong'}))).status).toBe(403);
    expect((await (await preview(req(body))).json()).price).toBe(12900);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(key());
    const q=await preview(req(body));
    expect(q.headers.get('Cache-Control')).toContain('no-store');
    expect(await q.json()).toMatchObject({price:3000,credit:9900,parts:[{cat:'annual',amount:9900}]});
    for(const override of [{strategyAmount:0},{strategyAmount:14900},{strategyAmount:3000,buyerName:'다른 사람'}]){
      expect((await prepare(req({...body,...override}))).status).toBe(409);
    }
    expect(await unlockLevel(id)).toBe(0);
    const result=await prepare(req({...body,amount:1,strategyAmount:3000}));
    const order=await result.json();
    expect(order.amount).toBe(3000);
    expect(await confirmOrder(order.paymentId,1)).toBeNull();
    expect(await unlockLevel(id)).toBe(0);
    expect(await confirmOrder(order.paymentId,3000)).toMatchObject({status:'paid'});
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
describe('개편 상품의 차액과 재열람 경계',()=>{
  const report=(cat:string,more:Partial<ReportInput>={}):ReportInput=>({...profile,cat,catalogVersion:2,...more});
  const purchase=(cat:string,amount:number,more:Partial<ReportInput>={})=>({input:report(cat,more),amount});
  const solo=report('strategy',{solo:true});
  const person={partner:bundle.partner};
  it.each(['daepyo','decade'])('기존 대표 3900원에서 %s로 1000원만 업그레이드한다',cat=>{
    const prior=receipts[0];
    expect(quoteFor(report(cat),[prior]).price).toBe(1000);
    const combined=[prior,purchase(cat,1000)];
    expect(quoteFor(solo,combined).price).toBe(5000);
    expect(quoteFor(bundle,[...combined,purchase('strategy',5000,{solo:true})]).price).toBe(3000);
  });
  it('단품과 1인 세트 할인을 중복으로 적용하지 않고 같은 동업자의 실결제액만 뺀다',()=>{
    const basic=purchase('gunghap',990,person);
    expect(quoteFor(report('duo',person),[basic]).price).toBe(2910);
    const both=[basic,purchase('duo',2910,person)];
    expect(quoteFor(bundle,both).price).toBe(9000);
    expect(quoteFor(solo,both).price).toBe(9900);
    expect(quoteFor(bundle,[purchase('gunghap',990,{ally:bundle.partner})]).price).toBe(12900);
    const step=[purchase('annual',6900),purchase('strategy',3000,{solo:true})];
    expect(quoteFor(bundle,step).price).toBe(3000);
    expect(quoteFor(bundle,[...step,basic]).price).toBe(2010);
    expect(quoteFor(bundle,[...step,...both]).price).toBe(0);
    expect(quoteFor({...bundle,partner:'1991-01-01'},[...step,...both]).price).toBe(3000);
    expect(quoteFor(solo,[purchase('newyear',6900),purchase('annual',0)]).price).toBe(3000);
  });
  it('달력 4종은 서로 차감하지만 연간 심층에는 적용되지 않는다',()=>{
    for(const cat of ['calendar','calendar_year','sajeong','bigyo']){
      for(const target of ['calendar','calendar_year','sajeong','bigyo']){
        expect(quoteFor(report(target),[purchase(cat,990)]).price).toBe(0);
      }
      expect(quoteFor(report('annual'),[purchase(cat,990)]).price).toBe(6900);
    }
  });
  it('발주처 세 곳은 3,930원만 결제하며 같은 곳·다른 명식은 더하지 않는다',async()=>{
    vi.mocked(buyerKeyFromCookie).mockReturnValue(key());
    const single=async(clientName:string,name=profile.name)=>{
      const r=await saveReport(report('balju',{name,client:'1990-03-01',clientName}));
      const order=await createOrder(r.id,990,2,null,'발주처 궁합 한 곳',{name:details().buyerName,phone:details().buyerPhone,key:key()});
      await confirmOrder(order.paymentId,990);
      return r;
    };
    const {id,token}=await single('가');
    await single('가');await single('나');await single('다');await single('라','다른 사람');
    const body={reportId:id,t:token,sku:'baljuPass',...details()};
    expect(await (await preview(req(body))).json()).toMatchObject({price:3930,credit:2970});
    expect((await prepare(req({...body,strategyAmount:6900}))).status).toBe(409);
    expect(await (await prepare(req({...body,strategyAmount:3930}))).json()).toMatchObject({amount:3930});
  });
  it('과거 3년판은 기존 보고서를 유지하며 새 10년판의 차액만 승인한다',async()=>{
    const acct='old-'+serial;
    vi.mocked(requireUser).mockResolvedValue({id:acct} as any);
    await paid(0,acct);
    const fresh=await saveReport(report('daepyo'),acct);
    const body={reportId:fresh.id,t:fresh.token,...details()};
    const q=await (await preview(req(body))).json();
    expect(q).toMatchObject({price:1000,credit:3900});
    const receipt=await (await prepare(req({...body,strategyAmount:1000}))).json();
    expect(receipt.amount).toBe(1000);
    await confirmOrder(receipt.paymentId,1000);
    const dup=await saveReport(report('daepyo'),acct);
    expect((await prepare(req({...body,reportId:dup.id,t:dup.token,strategyAmount:0}))).status).toBe(409);
  });
});
