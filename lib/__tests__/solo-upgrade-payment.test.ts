import {afterAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {POST as quote} from '@/app/api/payment/strategy-quote/route';
import {POST as prepare} from '@/app/api/payment/prepare/route';
import {POST as register} from '@/app/api/payment/kcp/register/route';
import {POST as pcReturn} from '@/app/api/payment/kcp/pc-return/route';
import {POST as mobileReturn} from '@/app/api/payment/kcp/mobile-return/route';
import {POST as find} from '@/app/api/report/find/route';
import {GET as reopen} from '@/app/api/report/get/route';
import {backend, getOrder, purchasesOf, saveReport, unlockLevel} from '../store';
import {BUYER_COOKIE, buyerKey} from '../buyer';

// 외부 통신을 모듈을 읽기 전부터 차단한다. 주문·할인·KCP 요청 생성과 응답 해석·
// 완료 기록은 서비스 코드를 사용하며, 거래등록/승인 서버 응답만 아래에서 만든다.
const {transport,jar}=vi.hoisted(()=>{
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');
  vi.stubEnv('BUYER_PEPPER','fixture');
  vi.stubEnv('NEXT_PUBLIC_KCP_TEST','1');
  vi.stubEnv('NEXT_PUBLIC_KCP_SITE_CD','T0000');
  vi.stubEnv('KCP_CERT_INFO','fixture');
  const transport=vi.fn();
  vi.stubGlobal('fetch',transport);
  return {transport,jar:new Map<string,{value:string}>()};
});
vi.mock('next/headers',()=>({cookies:()=>jar}));
vi.mock('../supabase/server',()=>({requireUser:async()=>null,authEnabled:()=>true,isAdmin:async()=>false}));
vi.mock('../notify',()=>({notifyPayment:vi.fn()}));

const origin='https://test.invalid';
const request=(path:string,data:object)=>new Request(origin+'/api/payment/'+path,{
  method:'POST',body:JSON.stringify(data),
});
const guest=()=>({buyerName:'가상거래'+sequence,buyerPhone:'01000000000',agree:true});
const customer=()=>buyerKey(guest().buyerName,guest().buyerPhone);
const identity={birth:'1978-04-05',gender:'F',catalogVersion:2} as const;
const solo={...identity,cat:'strategy',solo:true};
type Saved=Awaited<ReturnType<typeof saveReport>>;
const payload=({id,token}:Saved)=>({reportId:id,t:token,sku:'full',...guest()});
const order=(report:Saved,strategyAmount:number,overrides:object={})=>
  prepare(request('prepare',{...payload(report),strategyAmount,...overrides}));
const approvals:{id:string;amount:number}[]=[];
const registrations:{id:string;amount:number}[]=[];
let sequence=0;
let wrongAmount=false;

beforeEach(()=>{
  expect(backend()).toBe('memory');
  sequence++;
  jar.clear();
  approvals.length=0;
  registrations.length=0;
  wrongAmount=false;
  transport.mockReset().mockImplementation(async (url:string,init:RequestInit)=>{
    const data=JSON.parse(String(init.body));
    if(init.method!=='POST'||data.site_cd!=='T0000')throw new Error('invalid_test_request');
    if(url==='https://testsmpay.kcp.co.kr/trade/register.do'){
      registrations.push({id:data.ordr_idxx,amount:Number(data.good_mny)});
      return Response.json({Code:'0000',approvalKey:'fixture',PayUrl:origin});
    }
    if(url==='https://stg-spl.kcp.co.kr/gw/enc/v1/payment' && data.kcp_cert_info==='fixture'){
      approvals.push({id:data.ordr_no,amount:Number(data.ordr_mony)});
      return Response.json({res_cd:'0000',amount:wrongAmount?'9900':data.ordr_mony,tno:'fixture'});
    }
    throw new Error('network_disabled');
  });
});
afterAll(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

async function callback(id:string,mode:'pc'|'mobile'){
  const form=new URLSearchParams({ordr_idxx:id,enc_data:'fixture',enc_info:'fixture',tran_cd:'test',res_cd:'0000'});
  const handler=mode==='mobile'?mobileReturn:pcReturn;
  const response=await handler(new Request(origin+'/api/payment/kcp/'+mode+'-return',{method:'POST',body:form}));
  expect(response.status).toBe(303);
  const cookie=response.cookies.get(BUYER_COOKIE);
  if(cookie){
    expect(cookie.value).toBe(customer());
    expect(cookie.httpOnly).toBe(true);
    jar.set(BUYER_COOKIE,cookie);
  }
  return new URL(response.headers.get('location')!);
}
async function purchaseOwner(){
  const owner=await saveReport({...identity,cat:'daepyo'});
  const response=await order(owner,4900);
  expect(response.status).toBe(200);
  const {amount,paymentId}=await response.json();
  expect(amount).toBe(4900);
  expect((await callback(paymentId,'pc')).searchParams.get('paid')).toBe('1');
  expect(await unlockLevel(owner.id)).toBe(2);
  expect(jar.has(BUYER_COOKIE)).toBe(true);
  return owner;
}
async function buy(cat:'annual'|'newyear'|'strategy',price:number){
  const saved=await saveReport({...identity,cat,...(cat==='strategy'&&{solo:true})});
  const response=await order(saved,price);
  expect(response.status).toBe(200);
  const {paymentId,amount}=await response.json();
  expect(amount).toBe(price);
  expect((await callback(paymentId,'pc')).searchParams.get('paid')).toBe('1');
  return saved;
}
async function read(saved:Saved){
  const response=await reopen(new Request(origin+'/api/report/get?id='+saved.id+'&t='+saved.token));
  expect(response.status).toBe(200);
  const result=await response.json();
  expect(result).toMatchObject({level:2,mine:true,unlocked:true});
  return result;
}
const preview=(source:Saved)=>({reportId:source.id,t:source.token,cat:'strategy',soloUpgrade:true});
const estimate=async(input:object)=>{
  const response=await quote(request('strategy-quote',input));
  expect(response.status).toBe(200);
  return response.json();
};

describe('대표 사주에서 1인 세트로 이어지는 격리 결제',()=>{
  it('PC 첫 결제 4,900원 → 모바일 차액 5,000원만 승인하고 반복 콜백과 새 주문을 막는다',async()=>{
    const owner=await purchaseOwner();
    const target=await saveReport(solo);
    const expected={base:9900,credit:4900,price:5000,parts:[{cat:'daepyo',amount:4900}]};
    for(const input of [{reportId:owner.id,t:owner.token,cat:'strategy',soloUpgrade:true},payload(target)]){
      const response=await quote(request('strategy-quote',input));
      expect(await response.json()).toMatchObject(expected);
    }
    for(const invalid of [0,4900,9900]){
      const rejected=await order(target,invalid);
      expect(rejected.status).toBe(409);
      expect(await rejected.json()).toMatchObject({error:'quote_changed'});
    }
    const purchase=await order(target,5000);
    expect(purchase.status).toBe(200);
    const {paymentId,amount}=await purchase.json();
    expect(amount).toBe(5000);
    const registerCard=()=>register(request('kcp/register',{paymentId}));
    expect((await registerCard()).status).toBe(200);
    expect(registrations).toEqual([{id:paymentId,amount:5000}]);
    expect(await unlockLevel(target.id)).toBe(0);
    for(let i=0;i<2;i++){
      const dest=await callback(paymentId,'mobile');
      expect(dest.pathname).toBe('/report/'+target.id);
      expect(dest.searchParams.get('paid')).toBe('1');
      expect(dest.searchParams.get('t')).toBe(target.token);
    }
    expect(await getOrder(paymentId)).toMatchObject({status:'paid',amount:5000});
    expect(await unlockLevel(target.id)).toBe(2);
    expect((await registerCard()).status).toBe(409);
    const repeat=await order(target,5000);
    expect(repeat.status).toBe(409);
    expect(await repeat.json()).toMatchObject({error:'already_paid'});
    const duplicate=await saveReport(solo);
    const second=await order(duplicate,0,{differentSubject:true});
    expect(second.status).toBe(409);
    expect(await second.json()).toMatchObject({error:'matching_purchase'});
    expect(await unlockLevel(duplicate.id)).toBe(0);
    expect(await unlockLevel(owner.id)).toBe(2);
    expect(approvals.map(a=>a.amount)).toEqual([4900,5000]);
    expect(transport).toHaveBeenCalledTimes(3);
    expect((await purchasesOf(customer())).map(p=>[p.reportId,p.amount])).toEqual([[owner.id,4900],[target.id,5000]]);
  });
  it('다른 대표와 구매자 인증 전에는 차감하지 않고, 구매자 변경 시 기존 견적으로 결제할 수 없다',async()=>{
    await purchaseOwner();
    const target=await saveReport(solo);
    const other=await saveReport({...solo,birth:'1978-05-01'});
    const denied=await order(target,5000,{buyerName:'다른구매자'});
    expect(denied.status).toBe(409);
    expect(await denied.json()).toMatchObject({error:'quote_changed'});
    for(const report of [other,target]){
      if(report===target)jar.clear();
      expect(await (await quote(request('strategy-quote',payload(report)))).json()).toMatchObject({credit:0,price:9900});
      expect(await unlockLevel(report.id)).toBe(0);
    }
    expect(approvals.map(a=>a.amount)).toEqual([4900]);
  });
  it('승인 응답이 차감 전 금액이면 세트를 열지 않고 확인 전 재결제를 막는다',async()=>{
    await purchaseOwner();
    const target=await saveReport(solo);
    const {paymentId}=await (await order(target,5000)).json();
    wrongAmount=true;
    expect((await callback(paymentId,'pc')).searchParams.get('paid')).toBe('0');
    expect(await unlockLevel(target.id)).toBe(0);
    const retry=await order(target,5000);
    expect(retry.status).toBe(409);
    expect(await retry.json()).toMatchObject({error:'payment_pending'});
    expect((await callback(paymentId,'pc')).searchParams.get('paid')).toBe('0');
    expect(approvals.map(a=>a.amount)).toEqual([4900,5000]);
    expect((await purchasesOf(customer())).map(p=>p.amount)).toEqual([4900]);
  });
  it.each(['annual','newyear'] as const)('%s 6,900원 승인 뒤 견적부터 추가 승인까지 3,000원을 유지한다',async cat=>{
    const annual=await buy(cat,6900);
    const target=await saveReport(solo);
    for(const input of [preview(annual),payload(target)]){
      expect(await estimate(input)).toEqual({name:'대표 세트 1인',base:9900,price:3000,credit:6900,parts:[{cat:'annual',amount:6900}]});
    }
    expect((await quote(request('strategy-quote',{...preview(annual),t:'wrong'}))).status).toBe(403);
    expect((await order(target,9900)).status).toBe(409);
    const {paymentId,amount}=await (await order(target,3000)).json();
    expect(amount).toBe(3000);
    expect((await callback(paymentId,'mobile')).searchParams.get('paid')).toBe('1');
    expect(approvals.map(a=>a.amount)).toEqual([6900,3000]);
    expect((await read(annual)).cat).toBe(cat);
    expect((await read(target)).solo).toBe(true);
    expect(await estimate(preview(annual))).toMatchObject({hasSet:true,price:0});
  });
  it('두 단품을 보유하면 카드 요청 없이 0원 열람을 한 번만 발급하고 기존 세 권을 함께 다시 연다',async()=>{
    const owner=await purchaseOwner();
    const annual=await buy('annual',6900);
    const target=await saveReport(solo);
    for(const input of [preview(owner),preview(annual),payload(target)]){
      const q=await estimate(input);
      expect(q).toMatchObject({base:9900,price:0,credit:9900});
      expect(q.hasSet).toBeUndefined();
    }
    const free=await order(target,0);
    expect(await free.json()).toEqual({amount:0,unlocked:true,sku:'full'});
    expect((await order(target,0)).status).toBe(409);
    const copy=await saveReport(solo);
    expect(await estimate(payload(copy))).toMatchObject({price:0,hasSet:true});
    expect(await (await order(copy,0)).json()).toMatchObject({error:'matching_purchase'});
    expect((await purchasesOf(customer())).map(p=>p.amount)).toEqual([4900,6900,0]);
    for(const saved of [owner,annual,target])await read(saved);
    expect(transport).toHaveBeenCalledTimes(2);
  });
  it('세트를 먼저 보유한 대표는 기존 세트를 안내하고 다른 대표에게는 정가를 보여 준다',async()=>{
    const owned=await buy('strategy',9900);
    const copy=await saveReport(solo);
    expect(await estimate(payload(copy))).toMatchObject({price:0,hasSet:true});
    const duplicate=await order(copy,0,{differentSubject:true});
    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toMatchObject({error:'matching_purchase'});
    const other=await saveReport({...solo,birth:'1975-11-02'});
    const q=await estimate(payload(other));
    expect(q.price).toBe(9900);
    expect(q.hasSet).toBeUndefined();
    expect((await read(owned)).solo).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it.each([['daepyo',4900,5000],['annual',6900,3000]] as const)('%s를 다른 기기에서 복원한 후에만 차액 주문을 승인한다',async(cat,credit,due)=>{
    const original=cat==='daepyo'?await purchaseOwner():await buy('annual',6900);
    const target=await saveReport(solo);
    jar.clear();
    const restore=(name:string)=>find(new Request(origin+'/api/report/find',{
      method:'POST',body:JSON.stringify({name,phone:guest().buyerPhone}),
    }));
    expect((await restore('다른성함')).cookies.get(BUYER_COOKIE)).toBeUndefined();
    expect(await estimate(payload(target))).toMatchObject({credit:0,price:9900});
    expect((await order(target,due)).status).toBe(409);
    const restored=await restore(guest().buyerName);
    const {reports}=await restored.json();
    expect(reports).toMatchObject([{id:original.id,token:original.token}]);
    const key=restored.cookies.get(BUYER_COOKIE)!;
    expect(key.httpOnly).toBe(true);
    jar.set(BUYER_COOKIE,key);
    expect(await estimate(preview(original))).toMatchObject({credit,price:due});
    expect(await estimate(payload(target))).toMatchObject({credit,price:due});
    const {paymentId}=await (await order(target,due)).json();
    expect((await callback(paymentId,'pc')).searchParams.get('paid')).toBe('1');
    expect(approvals.map(a=>a.amount)).toEqual([credit,due]);
    await read(original);
  });
});
