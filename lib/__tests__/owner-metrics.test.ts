import {it,expect} from 'vitest';
import {type Path} from '../admin-blog';
import {ownerMetrics} from '../owner-metrics';
import type {Action} from '../blog-events';
import {aggregateFunnel,cleanJourney,encodeEvent,decodeEvent,type Journey,type FunnelEvent} from '../funnel';
import {ownerOffers} from '../owner-offer';
import {ownerConcerns} from '../owner-concern';
import sample from '../data/owner-sample.json';
import {parseScreen} from '../visit';

function path(browser:number,start:number,status:Path['status'],actions:Action[],products:string[]=[]):Path{
  const sales=products.map(item=>({item,amount:4900,at:'2026-12-30'}));
  return {browser,status,events:actions,clicks:[],via:'direct',post:undefined!,
    s:{start,last:start,orders:sales.length,sales,first:{kind:'home'},channel:'direct',
      flow:[{at:'',screen:{kind:'home'}},{at:'',screen:{kind:'home',action:'owner_v3'}},...actions.map(action=>({at:'',screen:{kind:'home' as const,action}}))]}};
}
it('관측한 방문만 세며 중복 입력, 미결제 진행 중, 재방문, 타 상품 추가 결제를 구분한다',()=>{
  const paths=[
    path(1,20,'paid',['read_sajeong','stage_starting','free_result','checkout_open'],['한 해 사업운']),
    path(1,10,'paid',['concern_income','concern_income','stage_running','free_result','free_result','sample_view','sample_open','buyer_start','order_submit','checkout_open','card_window'],['대표 사주 10년']),
    path(2,10,'recent',['concern_income','free_result','buyer_start']),
    path(3,10,'exit',['concern_expand','free_result']),
    path(4,10,'exit',['concern_income','free_result','checkout_open','buyer_start']),
    path(5,10,'paid',['input_view'],['대표 사주 10년','대표 사주 10년']),
  ];
  const {home,groups,steps}=ownerMetrics(paths,true);
  expect(home).toBe(6);
  const step=(part:string)=>steps.find(r=>r.title.includes(part));
  expect(step('주문 전 이탈')).toMatchObject({count:1,total:4});
  expect(step('주문 제출 전 이탈')).toMatchObject({count:1,total:2});
  expect(step('기질 펼침')).toMatchObject({count:0,total:5});
  expect(step('다른 상품')).toMatchObject({count:1,total:2});
  expect(step('재방문')).toMatchObject({count:1,total:5});
  expect(groups.find(g=>g.label==='남는 돈')).toMatchObject({visits:3,paid:1});
  expect(groups.find(g=>g.label==='입찰·계약 도구')?.visits).toBe(1);
  expect(ownerMetrics(paths,false).steps.filter(r=>r.title.includes('이탈')).every(r=>r.count===null)).toBe(true);
});
it('개인화 여정은 기존 집계와 구분하고, 신청 정보와 결제 성공을 브라우저에서 받지 않는다',()=>{
  const j:Journey={source:'home',id:'e'.repeat(32),cat:'daepyo',edition:3,ownerStage:'running'};
  const logged=cleanJourney({...j,phone:'연락처',name:'이름',birth:'1980-01-01',reading:'원문'});
  expect(logged).toEqual(j);
  const events:FunnelEvent[]=['birth_start','free_result','sample_view','sample_open','offer_jump','trait_open','checkout_open','buyer_start','card_window'];
  const rows=events.map(event=>{
    const slug=encodeEvent(j,event);
    expect(decodeEvent(slug)).toEqual({journey:j,event});
    expect(parseScreen({kind:'home',action:event,phone:'금지'})).toEqual({kind:'home',action:event});
    return {slug,created_at:''};
  });
  const stats=aggregateFunnel(rows,[j,j]).find(r=>r.source==='home'&&r.cat==='daepyo')!;
  expect(stats.after.free).toBe(0);
  expect(stats.personal).toEqual({free:1,checkout:1,paid:1});
  expect(decodeEvent(encodeEvent(j,'paid' as FunnelEvent))).toBeNull();
});
it('고민별로 다른 구매 안내와 실제 가상 사례 일곱 편이 있다',()=>{
  for(const i of [0,1,2])expect(new Set(ownerConcerns.map(c=>ownerOffers[c.id][i])).size).toBe(7);
  for(const {id} of ownerConcerns)expect(sample.examples[id].lines.length).toBeGreaterThan(1);
  expect(sample.years).toHaveLength(10);
  expect(sample.months).toHaveLength(2);
  expect(sample.pages).toBeGreaterThan(3);
});

it('개편 전 방문과 복채 결제는 새로운 단계와 상품 결제를 부풀리지 않는다',()=>{
  const earlier=path(1,1,'exit',['free_result','input_view']);
  earlier.s.flow.splice(1,1);
  const tip=path(2,2,'paid',['input_view','free_result','product_balju'],['복채']);
  const {steps,groups}=ownerMetrics([earlier,tip],true);
  expect(steps.find(s=>s.title.includes('기질 펼침'))?.total).toBe(1);
  expect(steps.find(s=>s.title.includes('주문 전 이탈'))?.count).toBe(1);
  expect(groups.find(g=>g.label==='입찰·계약 도구')).toMatchObject({visits:1,paid:0});
});
