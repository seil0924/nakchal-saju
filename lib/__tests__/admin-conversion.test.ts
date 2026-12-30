import {expect,it,vi} from 'vitest';
import {encodeEvent,type Journey} from '../funnel';
import {getFunnelStats} from '../admin-funnel';
import {orderLink} from '../funnel-order';

const db=vi.hoisted(()=>({from:vi.fn()}));
vi.mock('../supabase/admin',()=>({adminEnabled:()=>true,supabaseAdmin:()=>db}));

it('개편 전후 승인 비율은 원장의 유상 승인만 사용하고, 명당과 일반 리포트를 구분한다',async()=>{
  const j:Journey={id:'a'.repeat(32),cat:'newyear',source:'tool',edition:2};
  const top:Journey={...j,id:'b'.repeat(32),cat:'myeongdangTop'};
  const staff:Journey={...j,id:'c'.repeat(32)};
  const events=[j,top,staff].map(who=>({slug:encodeEvent(who,'free_result'),created_at:'2026-12-21'}));
  events.push({slug:orderLink('p2',top),created_at:'2026-12-21'});
  const payments=[{payment_id:'cancel',report_id:'r1',status:'cancelled'},{payment_id:'tip',report_id:'r2',item:'복채'},{payment_id:'p1',report_id:'r1'},{payment_id:'p2',report_id:null},{payment_id:'p3',report_id:'r2',user_id:'u'}].map(p=>({amount:4900,paid_at:new Date().toISOString(),...p,status:p.status??'paid'}));
  const reports=[{id:'r1',journey:j},{id:'r2',journey:staff}];
  const eq=vi.fn().mockReturnThis(),gt=vi.fn().mockReturnThis();
  db.from.mockImplementation((table:string)=>({
    select(){return this;},eq,gt,or(){return this;},gte(){return this;},order(){return this;},
    range:async()=>({data:table==='page_views'?events:table==='profiles'?[{id:'u',role:'admin'}]:payments}),
    in:async()=>({data:table==='profiles'?[{id:'u',role:'admin'}]:reports}),
  }));
  const s=await getFunnelStats(28);
  expect(s.paidReady).toBe(true);
  expect(eq).toHaveBeenCalledWith('kind','funnel_v1');
  expect(s.rows.find(r=>r.source==='tool'&&r.cat==='newyear')?.after).toMatchObject({free:1,paid:1});
  expect(s.rows.find(r=>r.source==='tool'&&r.cat==='myeongdangTop')?.after).toMatchObject({free:1,paid:1});
  db.from.mockImplementationOnce(()=>({select(){return this;},eq,gte(){return this;},order(){return this;},range:async()=>({data:events})}))
    .mockImplementationOnce(()=>{throw Error('unavailable');});
  expect(await getFunnelStats(7)).toMatchObject({ready:true,paidReady:false});
});
