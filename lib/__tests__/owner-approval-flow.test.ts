import {afterAll, expect, it, vi} from 'vitest';
import {POST as visit} from '@/app/api/visit/route';
import {POST as report} from '@/app/api/report/route';
import {POST as prepare} from '@/app/api/payment/prepare/route';
import {POST as receive} from '@/app/api/payment/kcp/pc-return/route';
import {backend, getOrder, getReport, purchasesOf, unlockLevel} from '../store';
import {buyerKey} from '../buyer';
import {fingerprint, stepOf} from '../visit-server';
import {VISIT_KIND} from '../visit';
import {aggregateVisitors, summarize} from '../admin-visitors';
import {isTestName} from '../admin-test';
import {cleanJourney} from '../funnel';
import {ownerPaths} from '../owner-comparison';

// 주문과 리포트는 앱의 메모리 저장소에 둔다. 방문 테이블 입출력과 외부 승인 응답만 대체한다.
const {rows,send}=vi.hoisted(()=>{
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');
  vi.stubEnv('DISCORD_PAY_WEBHOOK','');
  vi.stubEnv('BUYER_PEPPER','fixture');
  vi.stubEnv('NEXT_PUBLIC_KCP_TEST','1');
  vi.stubEnv('NEXT_PUBLIC_KCP_SITE_CD','T0000');
  vi.stubEnv('KCP_CERT_INFO','fixture');
  const send=vi.fn();
  vi.stubGlobal('fetch',send);
  return {rows:[] as {kind:string;slug:string;created_at:string}[],send};
});
vi.mock('../supabase/admin',()=>({
  adminEnabled:()=>true,
  supabaseAdmin:()=>({
    from(table:string){
      if(table!=='page_views')throw new Error('Unexpected table');
      return {
        insert(row:{kind:string;slug:string}){
          rows.push({...row,created_at:new Date().toISOString()});
          return {
            select:()=>({single:async()=>({data:row,error:null})}),
            abortSignal:async()=>({error:null}),
          };
        },
        delete:()=>({eq:()=>({lt:async()=>({error:null})})}),
      };
    },
  }),
}));
afterAll(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.unstubAllEnvs();});

const site='https://test.invalid/api/';
const post=(path:string,body:object)=>new Request(site+path,{
  method:'POST',headers:{'sec-fetch-site':'same-origin','user-agent':'Mozilla/5.0 (iPhone) Mobile'},
  body:JSON.stringify(body),
});
const journey={id:'c'.repeat(32),source:'home',cat:'daepyo',edition:4,ownerStage:'running'} as const;
const session={visitor:'a'.repeat(32),session:'b'.repeat(32),channel:'naver_blog'};
const buyer={buyerName:'가상상회',buyerPhone:'01000000000',agree:true};

async function readOrder(paymentId:string){
  const order=await getOrder(paymentId);
  if(!order)throw new Error('Missing order');
  const stored=await getReport(order.reportId);
  const receipts=await purchasesOf(buyerKey(buyer.buyerName,buyer.buyerPhone));
  const receipt=receipts.find(p=>p.reportId===order.reportId);
  // 메모리 모드에서는 paidAt이 비어 있으므로 완료 기록이 있을 때만 모의 시계로 채운다.
  return {
    payment_id:order.paymentId,report_id:order.reportId,status:order.status,amount:order.amount,
    paid_at:receipt ? receipt.paidAt??new Date().toISOString() : null,
    item:order.item??null,test:isTestName(buyer.buyerName)||isTestName(stored?.name),
    journey:cleanJourney(stored?.journey),
  };
}

it('홈 방문부터 대표 사주 모의 결제까지 동일한 방문·풀이·주문의 유료 승인만 한 번 집계한다',async()=>{
  expect(backend()).toBe('memory');
  vi.useFakeTimers({toFake:['Date']});
  const start=Date.parse('2026-12-30T10:00:00+09:00');
  vi.setSystemTime(start);
  const actions=[null,'free_result','sample_view','checkout_open'];
  for(const [index,action] of actions.entries()){
    vi.setSystemTime(start+index*10000);
    const screen={kind:'home',release:'v4',
      ...(action?{action,reading:journey.id,stage:journey.ownerStage}:{first:true})};
    const saved=await visit(post('visit',{screen,visit:{...session,seq:index+1}}));
    expect(await saved.json()).toEqual({ok:true});
  }
  const created=await report(post('report',{
    name:buyer.buyerName,birth:'1978-04-05',gender:'F',cat:'daepyo',
    ownerStage:journey.ownerStage,concern:'income',journey,
  }));
  expect(created.status).toBe(200);
  const {reportId,token}=await created.json();
  vi.setSystemTime(start+40000);
  const prepared=await prepare(post('payment/prepare',{
    ...buyer,reportId,t:token,sku:'full',strategyAmount:4900,visit:{...session,seq:actions.length},
  }));
  expect(prepared.status).toBe(200);
  const {paymentId,amount}=await prepared.json();
  expect(amount).toBe(4900);
  expect(rows).toHaveLength(5);
  for(const row of rows){
    expect(row.kind).toBe(VISIT_KIND);
    expect(stepOf(row)).toMatchObject({visitor:fingerprint(session.visitor),session:fingerprint(session.session)});
    for(const raw of [paymentId,journey.id,buyer.buyerName,buyer.buyerPhone])expect(row.slug).not.toContain(raw);
  }
  expect(stepOf(rows[0])).toMatchObject({screen:{kind:'home',release:'v4',first:true,device:'mobile'}});
  expect(stepOf(rows[1])).toMatchObject({screen:{reading:fingerprint(journey.id),stage:'running'}});
  expect(stepOf(rows[4])).toMatchObject({order:fingerprint(paymentId)});
  const pending=await readOrder(paymentId);
  expect(pending).toMatchObject({report_id:reportId,journey,status:'pending',paid_at:null});
  expect(ownerPaths(rows,[pending],Date.now()).paths).toMatchObject([{approved:false}]);

  vi.setSystemTime(start+60000);
  send.mockImplementation(async (url:string,init:RequestInit)=>{
    const data=JSON.parse(String(init.body));
    if(url!=='https://stg-spl.kcp.co.kr/gw/enc/v1/payment'||data.ordr_no!==paymentId||data.ordr_mony!=='4900'){
      throw new Error('Unexpected approval request');
    }
    return Response.json({res_cd:'0000',amount:data.ordr_mony,tno:'fixture'});
  });
  for(let i=0;i<2;i++){
    const response=await receive(new Request(site+'payment/kcp/pc-return',{
      method:'POST',body:new URLSearchParams({ordr_idxx:paymentId,enc_data:'fixture',enc_info:'fixture',tran_cd:'test',res_cd:'0000'}),
    }));
    expect(response.status).toBe(303);
    expect(new URL(response.headers.get('location')!).searchParams.get('paid')).toBe('1');
  }
  expect(send).toHaveBeenCalledTimes(1);
  expect(await unlockLevel(reportId)).toBe(2);
  const paid=await readOrder(paymentId);
  expect(paid).toMatchObject({payment_id:paymentId,report_id:reportId,status:'paid',amount:4900,journey,test:false});
  expect(paid.paid_at).toBe(new Date().toISOString());
  const visitors=aggregateVisitors(rows,[{...paid,paid_at:paid.paid_at!}],start);
  expect(visitors.unlinked).toBe(0);
  expect(summarize(visitors.people)).toMatchObject({sessions:1,ordered:1,buyers:1,purchases:1,amount:4900});
  expect(ownerPaths(rows,[paid],Date.now()).paths).toMatchObject([{
    release:'v4',channel:session.channel,device:'mobile',stage:'running',
    free:true,preview:true,checkout:true,approved:true,
  }]);
  for(const changes of [
    {payment_id:'other'},{amount:0},{status:'cancelled'},{journey:null},
    {paid_at:null},{journey:{...journey,edition:3 as const}},
    {journey:{...journey,id:'d'.repeat(32)}},{journey:{...journey,source:'direct' as const}},
    {journey:{...journey,cat:'annual'}},{journey:{...journey,ownerStage:'starting' as const}},
  ]){
    expect(ownerPaths(rows,[{...paid,...changes}],Date.now()).paths).toMatchObject([{approved:false}]);
  }
  const late=start+31*60000;
  expect(ownerPaths(rows,[{...paid,paid_at:new Date(late).toISOString()}],late).paths).toMatchObject([{approved:false}]);
  expect(ownerPaths(rows,[{...paid,test:true}],Date.now())).toMatchObject({paths:[],excluded:1});
  const moved=rows.map((row,i)=>i===4?{...row,slug:JSON.stringify({...JSON.parse(row.slug),session:fingerprint('other')})}:row);
  expect(ownerPaths(moved,[paid],Date.now()).paths).toMatchObject([{approved:false}]);
});
