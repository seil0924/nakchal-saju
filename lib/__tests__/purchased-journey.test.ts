import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {GET as open} from '@/app/api/report/get/route';
import {POST as start} from '@/app/api/report/route';
import {POST as next} from '@/app/api/report/next/route';
import {POST as prepare} from '@/app/api/payment/prepare/route';
import {POST as find} from '@/app/api/report/find/route';
import {buyerKey,buyerKeyFromCookie} from '../buyer';
import {isAdmin,requireUser} from '../supabase/server';
import {confirmOrder,createOrder,getOrder,getReport,purchasesOf,saveReport,unlockLevel} from '../store';
import {CAT_INFO,type CatKey} from '../report-categories';
import type {ReportInput} from '../report';
import {ownerConcerns} from '../owner-concern';

// 인메모리 원장과 로컬 Request만 사용한다. 카드사·회원 DB·메시지 전송은 호출하지 않는다.
vi.mock('../supabase/server',()=>({requireUser:vi.fn(),authEnabled:()=>true,isAdmin:vi.fn()}));
vi.mock('../buyer',async importOriginal=>({
  ...await importOriginal<typeof import('../buyer')>(), buyerKeyFromCookie:vi.fn(),
}));
const base='https://test.invalid/api/';
const birth='1972-03-25';
const post=(route:string,data:unknown)=>new Request(base+route,{method:'POST',
  headers:{'Content-Type':'application/json','sec-fetch-site':'same-origin'},body:JSON.stringify(data)});
const get=(id:string,token='')=>open(new Request(base+'report/get?'+new URLSearchParams({id,t:token})));
let seq=0;
let buyerName:string,device:string;
const buyerPhone='01000000000';
const order=(reportId:string,t:string,strategyAmount?:number)=>prepare(post('payment/prepare',{reportId,t,buyerName,buyerPhone,agree:true,gender:'F',strategyAmount}));
beforeEach(()=>{
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline test')));
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue(null);
  vi.mocked(isAdmin).mockResolvedValue(false);
  buyerName='보관함점검'+(++seq);
  device=buyerKey(buyerName,buyerPhone);
  vi.mocked(buyerKeyFromCookie).mockReturnValue(null);
});
afterEach(()=>{
  vi.unstubAllEnvs();vi.unstubAllGlobals();
});
async function previous(input:ReportInput,amount:number,user?:string){
  const report=await saveReport(input,user);
  const legacy:Partial<Record<CatKey,string>>={daepyo:'대표 사주',duo:'동업자 심층 궁합',strategy:'종합 사업가 사주'};
  const item=legacy[input.cat as CatKey]??CAT_INFO[input.cat as CatKey].name;
  const purchase=await createOrder(report.id,amount,2,user,item,{name:buyerName,phone:buyerPhone,key:device});
  await confirmOrder(purchase.paymentId,amount);
  return {...report,paymentId:purchase.paymentId};
}

describe('가격과 구성이 바뀌기 전 구매한 책 다시 열기',()=>{
  it.each(['ceo-role','card-growth','preview',undefined])('%s 기존 대표 사주는 그대로 열리고 10년판 차액을 확인하기 전에는 새 주문을 만들지 않는다',async focusId=>{
    const {id,token}=await previous({cat:'daepyo',birth,name:'사주점검',focusId,ownerStage:'running'},3900);
    const inaccessible=await (await get(id)).json();
    expect(inaccessible).toMatchObject({level:0,mine:false});
    expect(inaccessible.included).toBeUndefined();
    const reopened=await (await get(id,token)).json();
    expect(reopened).toMatchObject({level:2,unlocked:true,mine:true,cat:'daepyo'});
    expect(reopened.included.map((r:{id:string})=>r.id)).toEqual(ownerConcerns.map(r=>r.id));
    expect(reopened.included.every((r:{answer:string[]})=>r.answer?.length>0)).toBe(true);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const fresh=await (await start(post('report',{cat:'daepyo',birth,name:'사주점검',ownerStage:'running',concern:'income'}))).json();
    expect(fresh.consultation.current.id).toBe('income');
    expect(fresh.consultation.answer).toBeUndefined();
    expect(await (await order(fresh.reportId,fresh.token)).json()).toEqual({error:'matching_purchase'});
    expect(await unlockLevel(fresh.reportId)).toBe(0);
    expect(await purchasesOf(device)).toHaveLength(1);
    const upgrade=await (await order(fresh.reportId,fresh.token,1000)).json();
    expect(upgrade).toMatchObject({amount:1000,orderName:'낙찰사주 대표 사주 10년'});
    await confirmOrder(upgrade.paymentId,1000);
    const complete=await (await get(fresh.reportId,fresh.token)).json();
    expect(complete.sections.some((r:{mk:string})=>r.mk==='財九')).toBe(true);
    const old=await (await get(id,token)).json();
    expect(old.sections.some((r:{mk:string})=>r.mk==='財九')).toBe(false);
  });
  it('5,900원으로 구입한 동업 궁합은 다른 기기에서 찾고 열어도 원 구매 내용과 금액이 유지된다',async()=>{
    const input={birth,cat:'duo',partner:'1979-02-07'};
    const {id,paymentId}=await previous(input,5900);
    const match=await find(post('report/find',{name:buyerName,phone:buyerPhone}));
    expect(match.status).toBe(200);
    const {reports}=await match.json();
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({id,item:'동업자 심층 궁합'});
    const result=await (await get(id,reports[0].token)).json();
    expect(result).toMatchObject({cat:'duo',level:2,unlocked:true});
    expect(result.sections.filter((s:{html:string})=>s.html).map((s:{mk:string})=>s.mk)).toEqual(['同點','同',...CAT_INFO.duo.mks]);
    expect(await getOrder(paymentId)).toMatchObject({amount:5900,status:'paid'});
    expect(await (await order(id,reports[0].token)).json()).toEqual({error:'already_paid'});
  });
  it('동일 계정의 종합 사주는 다른 기기에서도 일곱 고민·동업·연간을 모두 읽는다',async()=>{
    const user='old-user';
    const {id}=await previous({birth,cat:'strategy',partner:'1978-09-25'},19900,user);
    vi.mocked(requireUser).mockResolvedValue({id:user} as any);
    const result=await (await get(id)).json();
    expect(result).toMatchObject({cat:'strategy',level:2,mine:true});
    expect(result.included).toHaveLength(7);
    expect(result.sections.filter((s:{html:string})=>s.html).map((s:{mk:string})=>s.mk))
      .toEqual(expect.arrayContaining([...CAT_INFO.duo.mks,...CAT_INFO.annual.mks,'策']));
  });
});

describe('첫 결제 후 새 상품 한 권을 선택하는 흐름',()=>{
  it.each([
    ['contracts','calendar',990],
    ['income','calendar',990],
    ['relief','calendar',990],
    ['start','newyear',6900],
    ['expand','newyear',6900],
    ['continue','calendar',990],
    ['trust','duo',3900],
  ] as const)('%s로 시작해 %s 기본 풀이를 본 뒤 직접 선택한 경우만 저장한다',async(concern,cat,amount)=>{
    const initial=await (await start(post('report',{birth,name:'사주점검',cat:'daepyo',ownerStage:concern==='start'?'starting':'running',concern}))).json();
    expect(initial.level).toBe(0);
    const first=await (await order(initial.reportId,initial.token)).json();
    expect(first.amount).toBe(4900);
    await confirmOrder(first.paymentId,first.amount);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const paid=await (await get(initial.reportId,initial.token)).json();
    expect(paid.consultation.current.id).toBe(concern);
    expect(paid.consultation.others).toHaveLength(6);
    expect(paid.nextTip[cat].body).toBeTruthy();
    const selected={id:initial.reportId,t:initial.token,cat,reuse:true,
      ...(cat==='duo'?{partner:'1979-02-07',partnerAgrees:true}:{})};
    const nextResult=await next(post('report/next',selected));
    expect(nextResult.status).toBe(200);
    const free=await nextResult.json();
    expect(free.reportId).not.toBe(initial.reportId);
    expect(JSON.stringify(free)).not.toContain(initial.reportId);
    expect(JSON.stringify(free)).not.toContain(initial.token);
    expect(await purchasesOf(device)).toHaveLength(1);
    expect((await getReport(initial.reportId))?.gender).toBe('F');
    const record=await getReport(free.reportId);
    for(const field of ['name','consent','genderAgrees','partnerAgrees','concern','buyerName','buyerPhone','id','token']) {
      expect(record).not.toHaveProperty(field);
    }
    const opened=await (await get(free.reportId,free.token)).json();
    expect(opened).toMatchObject({cat,level:0,unlocked:false,continuedFrom:'daepyo'});
    expect(opened.sections.some((s:{free:boolean;html:string})=>s.free&&s.html)).toBe(true);
    expect(opened.sections.every((s:{free:boolean;html:string})=>s.free||!s.html)).toBe(true);
    expect(opened.nextTip).toBeUndefined();
    const second=await (await order(free.reportId,free.token)).json();
    expect(second).toMatchObject({amount,orderName:'낙찰사주 '+CAT_INFO[cat].name});
    expect(await unlockLevel(free.reportId)).toBe(0);
    await confirmOrder(second.paymentId,second.amount);
    const full=await (await get(free.reportId,free.token)).json();
    expect(full).toMatchObject({cat,unlocked:true,level:2});
    const extra=cat==='duo'?['同點','同']:cat==='calendar'?[...CAT_INFO.sajeong.mks,...CAT_INFO.calendar_year.mks]:CAT_INFO.annual.mks;
    expect(full.sections.filter((s:{html:string})=>s.html).map((s:{mk:string})=>s.mk).sort()).toEqual([...CAT_INFO[cat].mks,...extra].sort());
    expect(await (await next(post('report/next',selected))).json()).toEqual({error:'matching_purchase'});
    // 반대 경로도 확인한다. 이어 산 책에는 이름이 없지만 일반 입력 화면은 이름을 필수로 받는다.
    const again=await (await start(post('report',{birth,name:'사주점검',cat,
      gender:'F',
      ...(cat==='duo'?{partner:'1979-02-07',partnerName:'동업자'}:{}),
    }))).json();
    const duplicate=await order(again.reportId,again.token);
    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toEqual({error:'possible_purchase'});
    expect(await unlockLevel(again.reportId)).toBe(0);
    expect(await purchasesOf(device)).toHaveLength(2);
  });
  it.each([['calendar','card-money'],['duo','card-partner'],['newyear','card-money']] as const)(
    '%s에서 대표 사주로 돌아가면 구매 계정의 기존 책을 안내한다',async(cat,focusId)=>{
      const user='saved-'+cat;
      const name='이전 주문';
      await previous({birth,name,cat:'daepyo',ownerStage:'running',focusId:'ceo-role'},3900,user);
      const {id}=await previous({birth,name,cat,...(cat==='duo'&&{partner:'1980-01-18'})},CAT_INFO[cat].price,user);
      vi.mocked(requireUser).mockResolvedValue({id:user} as any);
      const request={id,cat:'daepyo',reuse:true,stage:'running'};
      expect(await (await next(post('report/next',request))).json()).toEqual({error:'matching_purchase'});
      const starting=await (await next(post('report/next',{...request,stage:'starting'}))).json();
      const reopened=await (await get(starting.reportId)).json();
      expect(reopened).toMatchObject({level:0,cat:'daepyo',focus:{id:focusId}});
      expect(reopened.consultation).toBeUndefined();
      expect(await purchasesOf(device)).toHaveLength(2);
    });
  it('관리자 미리 보기는 구매 이력이나 다음 책 재사용 권한으로 처리하지 않는다',async()=>{
    vi.mocked(isAdmin).mockResolvedValue(true);
    const {id,token}=await saveReport({birth,cat:'daepyo',concern:'contracts'});
    expect(await (await get(id,token)).json()).toMatchObject({admin:true,level:2});
    expect((await next(post('report/next',{id,t:token,cat:'calendar',reuse:true}))).status).toBe(403);
    expect(await unlockLevel(id)).toBe(0);
    expect(await purchasesOf(device)).toHaveLength(0);
  });
});
