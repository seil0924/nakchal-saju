import {describe, it, expect, vi} from 'vitest';
import {UI_CHANGED, MEASURED_FROM, comparisonWindow,comparePaths,ownerPaths,type OwnerPath} from '../owner-comparison';
import {getOwnerComparison} from '../admin-owner-comparison';
import {fingerprint} from '../visit-server';
import {IDLE} from '../visit';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import OwnerComparison from '@/app/admin/funnel/OwnerComparison';

const db=vi.hoisted(()=>({from:vi.fn()}));
vi.mock('../supabase/admin',()=>({supabaseAdmin:()=>db,adminEnabled:()=>true}));
const moment=(offset:number)=>new Date(UI_CHANGED+offset).toISOString();
const path=(at:number,o:Partial<OwnerPath>={}):OwnerPath=>({
  at:UI_CHANGED+at,release:at<0?'v3':'v4',stage:'starting',device:'mobile',channel:'naver_blog',
  free:true,preview:true,checkout:true,approved:true,directCheckout:false,directApproval:false,...o,
});
const now=UI_CHANGED+IDLE*2;
const w=comparisonWindow(now);
const browser=fingerprint('browser'),session=fingerprint('session'),reading=fingerprint('reading');
const entry={kind:'home',first:true,device:'mobile',release:'v4'};
function row(seq:number,fields:object) {
  return {slug:JSON.stringify({visitor:browser,session,seq,channel:'naver_cafe',...fields}),created_at:moment(seq*1100)};
}
const action=(seq:number,action:string,extra={})=>row(seq,{screen:{kind:'home',release:'v4',action,reading,stage:'running',...extra}});

describe('기간·유입·기기·준비 단계가 일치하는 첫 방문끼리 비교',()=>{
  it('수정 전 데이터 수집 시작보다 일찍 잡지 않고 양 기간의 길이가 같다',()=>{
    expect(w.start).toBeGreaterThanOrEqual(MEASURED_FROM);
    expect(w.split-w.start).toBe(w.end-w.split);
    expect(w.duration).toBeGreaterThan(0);
    expect(comparisonWindow(UI_CHANGED+65000).duration).toBe(60000);
    expect(comparisonWindow(now,'week').end).toBeLessThanOrEqual(now-IDLE);
    expect(comparisonWindow(now,'day').duration).toBe(86400000);
  });
  it('뒤 단계만 관측하거나 다른 풀이·다른 세션·구버전이 섞인 기록을 이어 붙이지 않는다',()=>{
    const rows=[row(1,{screen:entry}),action(2,'free_result')];
    const path=[...rows,action(3,'sample_view',{reading:fingerprint('other')}),action(4,'checkout_open')];
    expect(ownerPaths(path,[],now).paths).toMatchObject([{preview:false,checkout:false,directCheckout:true}]);
    expect(ownerPaths([action(1,'free_result'),action(2,'checkout_open')],[],now).paths).toEqual([]);
    expect(ownerPaths([...rows,action(3,'sample_open',{release:'v3'})],[],now)).toMatchObject({mixed:1,paths:[]});
    const ordered=[...rows,action(3,'sample_open'),action(4,'checkout_open')].reverse();
    expect(ownerPaths(ordered,[],now).paths).toMatchObject([{preview:true,checkout:true,approved:false}]);
  });
  it('유입처·기기·단계 중 하나라도 다르거나 미확인이면 증감을 내지 않는다',()=>{
    const paths=[path(-1000),path(0),path(100,{stage:'running'}),path(100,{channel:'google'}),
      path(100,{device:'desktop'}),path(-500,{device:'unknown'}),path(500,{device:'unknown'}),
      path(300,{release:'v3'}),path(w.duration)];
    const result=comparePaths(paths,w,now);
    expect(result.pairs.filter(g=>g.comparable)).toHaveLength(1);
    expect(result.before.first).toBe(2);
    expect(result.after.first).toBe(5);
    expect(comparePaths(paths,w,UI_CHANGED+1000).pending).toBe(7);
  });
  it('단계별 이탈 분모, 바로 주문한 유상 승인과 관찰 중인 방문을 구분한다',()=>{
    const paths=[path(-1000),path(10,{approved:false}),path(20,{approved:false,checkout:false}),
      path(30,{preview:false,checkout:false,approved:false,directCheckout:true,directApproval:true})];
    const summary=comparePaths(paths,w,now);
    expect(summary.after).toMatchObject({first:3,free:3,preview:2,checkout:1,lostFree:1,lostOrder:1,paid:1,direct:1,approved:0});
    const html=(pending:number)=>renderToStaticMarkup(createElement(OwnerComparison,{days:7,result:{window:w,full:true,summary:{...summary,pending,excluded:0,mixed:0}}}));
    expect(html(0)).toContain('33.3%');
    expect(html(0)).toContain('50.0%');
    expect(html(1)).not.toContain('33.3%');
    expect(html(1)).toContain('관찰 중');
  });
  it('원장 또는 기간이 비면 실제 0건과 구분하고 점검 주문은 첫 방문부터 뺀다',async()=>{
    const visit=[row(1,{screen:entry}),action(2,'free_result'),row(3,{order:fingerprint('op')})];
    db.from.mockImplementation((table:string)=>({
      select(){return this;},gte(){return this;},lt(){return this;},eq(){return this;},order(){return this;},
      range:async()=>({data:table==='page_views'?visit:table==='payments'?[{payment_id:'op',status:'failed',user_id:'admin'}]:[{id:'admin',role:'admin'}]}),
    }));
    const result=await getOwnerComparison('release',now);
    expect(result.summary).toMatchObject({excluded:1,before:{first:0},after:{first:0}});
    db.from.mockImplementation(()=>{throw Error('db');});
    expect((await getOwnerComparison('release',now)).summary).toBeNull();
    expect((await getOwnerComparison('week',now)).full).toBe(false);
  });
});
