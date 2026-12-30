import {expect,it} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fingerprint} from '../visit-server';
import {encodeEvent} from '../funnel';
import {repeatMetrics,visitIndex,type RepeatOrder} from '../repeat-metrics';
import {purchaseInsights,type Segment} from '../purchase-insights';
import Insights from '@/app/admin/funnel/Insights';

const boundary=Date.parse('2026-12-30T09:00:00Z');
const at=(minute:number)=>new Date(boundary+60000*minute).toISOString();
const since=boundary-3600000,now=boundary+5400000;
const reading='e'.repeat(32);
const step=(min:number,who:string,seq:number,data:object)=>({
  created_at:at(min),slug:JSON.stringify({visitor:fingerprint('v'+who),session:fingerprint(who),
    channel:'naver_search',seq,...data}),
});
const entry=(m:number,who:string,first=true,device='mobile')=>step(m,who,1,{screen:{
  first,kind:'home',device,release:'v4',setGuide:m>=0,milestones:2,
}});
const action=(n:number,name:string,who='b',id=reading)=>step(n,who,n,{screen:{
  kind:name.startsWith('review_')?'report':'home',action:name,release:'v4',reading:fingerprint(id),
}});
const link=(n:number,id:string,who='b')=>step(n,who,10+n,{order:fingerprint(id)});
const paid=(m:number,id:string,customer:string,product:RepeatOrder['product'],amount:number):RepeatOrder=>({
  payment_id:id,customer,product,amount,status:'paid',test:false,created_at:at(m-1),paid_at:at(m),
});
const old=paid(-10,'earlier','old','annual',6900);
const owner={...paid(6,'owner','owner-payer','daepyo',4900),reading};
const plus=paid(10,'extra','owner-payer','solo',5000);
const visit=[entry(-20,'a'),link(-5,'earlier','a'),entry(0,'b'),entry(0,'b'),action(2,'free_result'),
  action(3,'set_offer_view'),action(3,'set_offer_view'),action(4,'set_offer_click'),link(5,'owner'),
  action(7,'review_open'),action(8,'review_done'),action(9,'review_done'),link(9,'extra')];
const free=(id=reading)=>({created_at:at(2),slug:encodeEvent({id,source:'home',cat:'daepyo',edition:4},'free_result')});
const check=(rows=visit,orders=[owner,plus,old],filter:Segment={})=>
  purchaseInsights(visitIndex(rows,orders,now),orders,[free(),free(),free('c'.repeat(32))],since,now,filter);

it('동일 풀이의 안내와 클릭을 한 번만 세고 같은 책의 실제 결제 후 작성 순서를 확인한다',()=>{
  const s=check();
  expect(s.actions).toEqual({views:1,clicks:1,opens:1,done:1,eligible:1});
  expect(s.summary).toMatchObject({buyers:2,revenue:16800,owners:1,annual:1,plus5:1,plus3:0,initial:2,direct:0});
  expect(s.visits).toMatchObject({visitors:2,sessions:2,first:2,free:2,matched:1,onFirst:1,freeSessions:1});
  expect(s.comparison).toEqual({split:boundary,duration:3600000,
    before:{visitors:1,first:1,sets:0,revenue:6900},after:{visitors:1,first:1,sets:1,revenue:9900}});
  for(const value of [reading,'owner-payer',fingerprint('vb'),fingerprint('owner')])expect(JSON.stringify(s)).not.toContain(value);
});
it('재방문, 누락, 연결되지 않은 풀이를 첫 방문으로 만들지 않는다',()=>{
  const s=check([entry(0,'b',false),action(2,'free_result'),action(3,'free_result','c','f'.repeat(32)),
    action(4,'set_offer_click'),action(5,'review_open'),action(7,'review_done')]);
  expect(s.visits).toMatchObject({sessions:2,first:0,returning:1,missing:1,free:2,matched:1,onFirst:0,visitOnly:1});
  expect(s.actions).toMatchObject({clicks:0,opens:0,done:0});
  expect(s.comparison.after.visitors).toBe(0);
});
it('과거 승인, 다른 기기 차액 결제, 원장만 있는 고객, 미완료 및 중복을 구분한다',()=>{
  const full=paid(3,'whole','new','solo',9900);
  const orders=[old,paid(4,'annual-extra','old','solo',3000),paid(-80,'prior','back','annual',6900),
    paid(5,'return','back','solo',9900),full,full,{...owner,test:true},
    {...plus,status:'cancelled'}, {...plus,payment_id:'x',status:'cancelled',paid_at:null},
    {...plus,payment_id:'y',status:'failed',paid_at:null},{...plus,payment_id:'z',amount:0}];
  const s=check(visit,orders);
  expect(s.summary).toMatchObject({buyers:3,annual:1,plus3:1,initial:2,direct:1});
  expect(s.ledger).toMatchObject({duplicates:1,test:1,refunded:1,cancelled:1,failed:1,zero:1,approved:4});
  expect(s.actions.views).toBe(0);
  expect(s.visits?.first).toBe(1);
  expect(s.visits?.free).toBe(1);
  const mobile=check(visit,orders,{device:'mobile',channel:'naver_search'});
  expect(mobile.summary).toMatchObject({buyers:1,annual:1,plus3:1,direct:0,revenue:6900});
  expect(check(visit,orders,{device:'desktop'}).summary.buyers).toBe(0);
});
it('미관찰 기간과 동의 미확인은 0%로 표시하지 않는다',()=>{
  const insights=check([],[]);
  expect(insights.comparison.duration).toBe(0);
  const html=renderToStaticMarkup(createElement(Insights,{stats:{...repeatMetrics([],[],since,now),insights,reviews:null}}));
  expect(html).toContain('보류했습니다');
  expect(html).not.toContain('0.0%');
  expect(html).toContain('방문자당 매출');
});
