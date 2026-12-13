import {expect,it} from 'vitest';
import {aggregateFunnel,encodeEvent,type Journey,type FunnelEvent} from '../funnel';
import {reviewFunnel} from '../funnel-review';

const a:Journey={id:'a'.repeat(32),source:'home',cat:'daepyo'};
const b:Journey={...a,id:'b'.repeat(32),source:'ceo'};
const c:Journey={...a,id:'c'.repeat(32)};
const d:Journey={...b,cat:'sajeong'};
const rows=(j:Journey,...events:FunnelEvent[])=>events.map(e=>({slug:encodeEvent(j,e),created_at:'2026-12-10T00:00:00Z'}));
it('무료와 결제를 같은 상품·같은 출처·같은 여정으로 묶는다',()=>{
  const r=aggregateFunnel([...rows(a,'free_result','free_result','checkout_open'),...rows(b,'free_result'),...rows(c,'checkout_open'),...rows(d,'free_result')],[a,a,c,d]);
  expect(reviewFunnel(r,'daepyo',true)).toMatchObject({free:2,checkout:1,paid:1});
  expect(reviewFunnel(r,'sajeong',true)).toMatchObject({free:1,checkout:0,paid:1});
});
it('원장 로딩에 실패한 상태에서 결제 누락을 단정하지 않는다',()=>{
  const r=aggregateFunnel(rows(a,'payment_start'),[]);
  const missing=reviewFunnel(r,'daepyo',false);
  expect(missing.paid).toBeNull();
  expect(missing.signals).toEqual([]);
  expect(reviewFunnel(r,'daepyo',true).signals[0]).toMatchObject({from:'payment_start',missing:1});
});
it('다음 단계가 덜 관측된 구간 세 곳을 누락 건수 순으로 올린다',()=>{
  const r=aggregateFunnel([...rows(a,'input_view','preview_view','payment_start'),...rows(b,'input_view'),...rows(c,'input_view')],[]);
  const s=reviewFunnel(r,'daepyo',true);
  expect(s.signals).toHaveLength(3);
  expect(s.signals[0]).toMatchObject({from:'input_view',missing:2,source:'home'});
});
