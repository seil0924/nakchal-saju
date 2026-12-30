import { it, expect, vi, afterEach } from 'vitest';
import { webcrypto } from 'node:crypto';
import { parseScreen } from '../visit';
import { encodeEvent, decodeEvent, aggregateFunnel } from '../funnel';

const send = vi.fn().mockResolvedValue({ok:true});
function browser(search='') {
  const storage = () => {
    const map = new Map<string,string>();
    return {getItem:(k:string)=>map.get(k),setItem:(k:string,v:string)=>map.set(k,v)};
  };
  vi.stubGlobal('document',{referrer:''});
  vi.stubGlobal('window',{location:{search}});
  vi.stubGlobal('crypto',webcrypto);
  vi.stubGlobal('localStorage',storage());
  vi.stubGlobal('sessionStorage',storage());
  vi.stubGlobal('navigator',{});
  vi.stubGlobal('fetch',send);
}
afterEach(()=>{vi.unstubAllGlobals();vi.resetModules();send.mockClear()});
const j={id:'a'.repeat(32),source:'home' as const,cat:'daepyo',ownerStage:'starting' as const};
it('첫 방문과 대표 풀이 행동에 동일한 화면 버전과 방문 순서를 보낸다',async()=>{
  browser('?utm_source=google');
  const {recordVisit,HOME_RELEASE}=await import('../visit-client');
  const {trackFunnel}=await import('../funnel-client');
  recordVisit({kind:'home'});
  trackFunnel(j,'free_result');trackFunnel(j,'free_result');
  trackFunnel(j,'sample_view');trackFunnel(j,'checkout_open');
  recordVisit({kind:'home'});
  const events=send.mock.calls.filter(c=>c[0]==='/api/visit').map(c=>JSON.parse(c[1].body));
  expect(events.map(e=>e.visit.seq)).toEqual([1,2,3,4,5]);
  expect(new Set(events.map(e=>e.visit.session)).size).toBe(1);
  expect(events.map(e=>e.screen.first===true)).toEqual([true,false,false,false,false]);
  for (const e of events) expect(e.screen.release).toBe(HOME_RELEASE);
  for (const e of events.slice(1,4)) expect(parseScreen(e.screen)).toMatchObject({reading:j.id,stage:'starting'});
  expect(parseScreen({kind:'home',release:'token',device:'private',first:'yes'})).toEqual({kind:'home'});
});
it.each(['?qa=1','?test=1','?utm_source=test'])('점검 유입 %s 는 탭 안에서 방문·주문·분석 이벤트에서 빠진다',async search=>{
  browser(search);
  const {recordVisit,orderVisit}=await import('../visit-client');
  const {trackFunnel}=await import('../funnel-client');
  recordVisit({kind:'home'});
  window.location.search='';
  trackFunnel(j,'free_result');
  expect(orderVisit()).toBeUndefined();expect(send).not.toHaveBeenCalled();
});

it('비용 습관을 연결한 화면에서 시작한 주문은 이전 화면과 분리한다',()=>{
  const journey = {...j,edition:4 as const};
  const slug=encodeEvent(journey,'free_result');
  expect(decodeEvent(slug)?.journey).toEqual(journey);
  const s=aggregateFunnel([{slug,created_at:'2026-12-30'}],[journey]).find(r=>r.source==='home'&&r.cat==='daepyo')!;
  expect(s.personal.free).toBe(0);
  expect(s.connected).toEqual({free:1,checkout:0,paid:1});
});
