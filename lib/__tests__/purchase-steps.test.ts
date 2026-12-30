import {describe,expect,it,vi,afterEach} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {webcrypto} from 'node:crypto';
import {firstSteps} from '../purchase-steps';
import {ownerPaths,type ComparisonOrder} from '../owner-comparison';
import {IDLE} from '../visit';
import {fingerprint} from '../visit-server';
import {siteTags} from '../site-tags';
import PurchaseSteps from '@/app/admin/funnel/PurchaseSteps';
import {repeatMetrics} from '../repeat-metrics';

const start=Date.parse('2026-12-30T07:45:00Z'),now=start+IDLE;
const iso=(t:number)=>new Date(start+t).toISOString();
const visitor=fingerprint('browser'),session=fingerprint('session'),id='a'.repeat(32),reading=fingerprint(id);
const order:ComparisonOrder={payment_id:'key',status:'paid',paid_at:iso(400),test:false,amount:4900,
  journey:{source:'home',cat:'daepyo',id,edition:4,ownerStage:'running'}};
const row=(seq:number,data:object)=>({slug:JSON.stringify({visitor,session,channel:'naver_cafe',seq,...data}),created_at:iso(seq-1)});
const entry=row(1,{screen:{kind:'home',first:true,release:'v4',device:'mobile',milestones:2}});
const action=(seq:number,action:string,extra={})=>row(seq,{screen:{kind:'home',action,reading,stage:'running',release:'v4',...extra}});
const sent=row(10,{order:fingerprint(order.payment_id)});
const visit=[entry,action(2,'concern_income'),action(3,'birth_start'),action(4,'birth_complete'),
  action(5,'free_result'),action(6,'sample_open'),action(7,'bridge_click'),action(8,'checkout_open'),
  action(9,'order_submit'),sent,action(11,'card_window')];
const paths=(rows=visit,pay=order)=>ownerPaths(rows,[pay],now).paths;

describe('첫 결제 단계 및 세트 이동',()=>{
  it('같은 브라우저 첫 방문·첫 고민·첫 풀이에서 중복과 재전송은 한 번만 센다',()=>{
    const records=paths([...visit,...visit,action(12,'concern_start')].reverse());
    expect(records).toHaveLength(1);
    const flow=firstSteps(records,now);
    expect(flow).toMatchObject({first:1,done:1,pending:0,choices:1,paid:1});
    expect(flow.concerns).toHaveLength(7);
    expect(flow.concerns.filter(c=>c.count)).toEqual([{label:'매출은 있는데 돈이 안 남아요',count:1}]);
    for(const row of flow.rows)expect(row).toMatchObject({base:1,advanced:1});
    expect(firstSteps(records,now-1)).toMatchObject({first:1,pending:1,done:0,paid:0});
  });
  it('잘못된 날짜·다른 풀이·관측 전 항목은 완료로 간주하지 않는다',()=>{
    const invalid=paths([...visit.slice(0,3),action(4,'birth_error')]);
    expect(firstSteps(invalid,now).rows[2]).toMatchObject({base:1,advanced:0});
    const unrelated=paths([...visit.slice(0,3),action(4,'birth_complete',{reading:fingerprint('other')}),...visit.slice(4)]);
    expect(firstSteps(unrelated,now).rows[3].base).toBe(0);
    const old=paths([row(1,{screen:{kind:'home',first:true,release:'v4'}}),...visit.slice(1)]);
    expect(firstSteps(old,now).rows[2].base).toBe(0);
    expect(firstSteps(paths(visit.filter((_,i)=>i!==5)),now)).toMatchObject({paid:1,direct:1});
  });
  it('실패·취소·환불·0원·서버 미연결·다른 여정·점검 주문은 승인에서 빠진다',()=>{
    for(const change of [{amount:0},{status:'failed'},{status:'cancelled'},{status:'refunded'},{status:'pending'},
      {payment_id:'other'},{journey:{...order.journey,id:'b'.repeat(32)}}]){
      expect(firstSteps(paths(visit,{...order,...change}),now).paid).toBe(0);
    }
    expect(firstSteps(paths(visit,{...order,test:true}),now).first).toBe(0);
  });
  it('필터별 노출과 비어 있는 비율, 원장 조회 오류를 구별한다',()=>{
    const props={steps:{paths:paths(),now,start:iso(0),mixed:0,excluded:0},repeat:repeatMetrics([],[],start,now),days:7,period:'release'};
    const mobile=renderToStaticMarkup(createElement(PurchaseSteps,{...props,channel:'naver_cafe',device:'mobile'}));
    expect(mobile).toContain('100.0%');
    expect(mobile).not.toContain(visitor);
    expect(mobile).not.toContain(id);
    const desktop=renderToStaticMarkup(createElement(PurchaseSteps,{...props,device:'desktop'}));
    expect(desktop).not.toContain('0.0%');
    expect(desktop).toContain('—');
    const failed=renderToStaticMarkup(createElement(PurchaseSteps,{...props,steps:null,repeat:null}));
    expect(failed).toContain('집계를 보류');
  });
});

const store=()=>{const map=new Map<string,string>();return {
  setItem:(k:string,v:string)=>map.set(k,v),getItem:(k:string)=>map.get(k),removeItem:(k:string)=>map.delete(k)
};};
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
async function browser(search:string) {
  vi.resetModules();vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('navigator',{});
  vi.stubGlobal('localStorage',store());vi.stubGlobal('sessionStorage',store());
  vi.stubGlobal('window',{location:{search,hostname:'nakchalsaju.com'}});vi.stubGlobal('document',{referrer:''});
  const fetch=vi.fn().mockResolvedValue({ok:true});
  vi.stubGlobal('fetch',fetch);
  const client=await import('../visit-client');
  return {...client,fetch};
}
it('세트 입력 진입에는 주문번호·연락처·생일·주소 없이 한 번만 익명 풀이를 연결한다',async()=>{
  const client=await browser('?birth=19740101&name=가상점검&phone=01000000000');
  client.recordVisit({kind:'report'});
  client.rememberSoloSource(id);
  client.recordVisit({kind:'reading'});client.recordSoloEntry();client.recordSoloEntry();
  const screens=client.fetch.mock.calls.map(([,r])=>JSON.parse(r.body).screen);
  expect(screens[0]).toMatchObject({kind:'report',milestones:2});
  expect(screens[2]).toMatchObject({action:'solo_move',reading:id});
  expect(screens[3].reading).toBeUndefined();
  expect(JSON.stringify(client.fetch.mock.calls)).not.toMatch(/19740101|가상점검|01000000000/);
});
it.each(['?qa=1','?test=1','?utm_source=Internal'])('점검 탭의 태그, 전환, 후속 화면 방문 제외 %s',async search=>{
  const client=await browser(search);
  const {trackFunnel}=await import('../funnel-client');
  const load=vi.fn();
  const ctx={addEventListener:vi.fn(),removeEventListener:vi.fn()};
  const run=new Function('window','location','document','localStorage','sessionStorage',siteTags);
  run(ctx,{search,pathname:'/'},{createElement:load},localStorage,sessionStorage);
  client.recordVisit({kind:'home'});
  window.location.search='';
  client.recordVisit({kind:'reading'});client.recordSoloEntry();
  trackFunnel(order.journey,'birth_complete');
  expect(client.orderVisit()).toBeUndefined();expect(load).not.toHaveBeenCalled();expect(client.fetch).not.toHaveBeenCalled();
});
