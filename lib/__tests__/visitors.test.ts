import { it, expect, vi, afterEach, beforeEach } from 'vitest';
import { webcrypto } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import VisitorsReport from '@/app/admin/visitors/VisitorsReport';
import { aggregateVisitors, summarize, breakdown } from '../admin-visitors';
import { fingerprint, stepOf } from '../visit-server';
import { channelOf, IDLE, LIFE, parseScreen, parseVisit } from '../visit';
import { srcOf } from '../track-src';

const start = Date.parse('2026-12-27T15:00:00Z');
const at = (i:number) => new Date(start+1000*i).toISOString();
const token = (i:number) => i.toString(16).padStart(32,'0');
const visit = {visitor:token(1),session:token(2),channel:'naver_cafe',seq:1};
function row(t:number, data:object) {
  return {created_at:at(t), slug:JSON.stringify({...visit,seq:t+10,...data})};
}
const records = [
  row(2,{screen:{kind:'report'}}),row(-1,{screen:{kind:'tool',slug:'myeongdang'}}),
  row(3,{order:fingerprint('payment-one')}),row(3,{order:fingerprint('payment-one')}),
  row(8,{screen:{kind:'tool',slug:'thanks'}}),
  row(3000,{session:token(3),screen:{kind:'home'},channel:'direct'}),
  row(3010,{session:token(3),order:fingerprint('payment-two'),channel:'direct'}),
  row(5,{visitor:token(4),screen:{kind:'fortune',slug:'2027'},channel:'naver_blog'}),
  row(6,{visitor:token(4),order:fingerprint('refunded'),channel:'naver_blog'}),
  row(-2,{session:token(6),visitor:token(6),screen:{kind:'reading'}}),
  {slug:'old-bad-record',created_at:at(0)},
];
const pay = (key:string,t:number) => ({payment_id:key,paid_at:at(t),status:'paid',amount:5900,item:'대표 사주'});
const payments = [pay('payment-one',5),pay('payment-two',3012),pay('payment-one',5),pay('unlinked',9),
  {...pay('refunded',7),status:'cancelled'}, {...pay('free',2),amount:0},pay('old',-4),
  {...pay('test',4),buyer_name:'점검용'}, {...pay('failed',4),status:'failed'}];

it('자정 전 진입·재방문·복수 구매·중복 연결과 취소를 처리한다',()=>{
  const {people,unlinked} = aggregateVisitors(records,payments,start);
  expect(unlinked).toBe(1);
  expect(summarize(people)).toEqual({visitors:2,sessions:3,ordered:2,buyers:1,purchases:2,amount:11800});
  expect(breakdown(people,p=>p.channel)[0]).toMatchObject({label:'naver_cafe',buyers:1,visitors:1});
  expect(people[0].sessions[1].channel).toBe('direct');
  expect(people[0].sessions[0].flow.map(e=>'sale' in e?'paid':'order' in e?'order':e.screen.kind))
    .toEqual(['tool','report','order','paid','tool']);
  expect(people[1].sales).toHaveLength(0);
  expect(JSON.stringify(people)).not.toContain(token(1));
});
it('순서가 바뀐 전송은 화면 순번으로 복구하고 페이지 없는 결제는 미연결로 둔다',()=>{
  const {people,unlinked} = aggregateVisitors([row(2,{seq:1,screen:{kind:'home'}}),row(1,{seq:2,screen:{kind:'reading'}}),
    row(5,{session:token(7),order:fingerprint('payment-one')})],[pay('payment-one',6)],start);
  expect(people[0].first.kind).toBe('home');
  expect(unlinked).toBe(1);
});
it('경로 필터, 실제 승인 금액, 원장 오류 안내를 렌더링하고 내부 식별값은 내보내지 않는다',()=>{
  const data = {...aggregateVisitors(records,payments,start),since:at(0),paidReady:true};
  const html = renderToStaticMarkup(createElement(VisitorsReport,{data,days:7,filters:{state:'paid'}}));
  for (const name of ['네이버 카페','개운명당 지도','대표 사주','11,800원','50.0%','경로 미연결 1건']) expect(html).toContain(name);
  for (const name of ['payment-one',token(1),fingerprint('payment-two')]) expect(html).not.toContain(name);
  const disabled = renderToStaticMarkup(createElement(VisitorsReport,{data:{...data,paidReady:false,people:aggregateVisitors(records,[],start).people},days:1,filters:{}}));
  expect(disabled).toContain('결제 내역을 확인하지 못해');
  // 원장 오류가 있어도 일반 재방문율은 관측 가능하다. 결제 관련 비율만 미확인으로 남겨야 한다.
  expect(disabled).toContain('기간 내 재방문 브라우저');
  for(const key of ['전환율','같은 방문 결제','방문 → 결제']){
    expect(disabled).toContain('data-label="'+key+'">—</td>');
    expect(disabled).not.toMatch(new RegExp('data-label="'+key+'">[0-9]'));
  }
  expect(disabled).not.toContain('>0.0%<');
});
it('방문자 키, 허용된 화면 및 채널만 남긴다',()=>{
  expect(parseVisit({...visit,email:'private'})).toEqual(visit);
  expect(parseVisit({...visit,visitor:'name'})).toBeNull();
  expect(parseVisit({...visit,channel:'https://private'})).toBeNull();
  expect(parseScreen({kind:'order',slug:token(1)})).toBeNull();
  expect(parseScreen({kind:'report',slug:'private'})).toEqual({kind:'report'});
  expect(parseScreen({kind:'tool',slug:'login?a=1'})).toBeNull();
  expect(stepOf({slug:null,created_at:'bad'})).toBeNull();
});
it.each([
  ['https://m.cafe.naver.com/post?q=private','','naver_cafe'],
  ['https://blog.naver.com/a','','naver_blog'],['https://m.search.naver.com/query','','naver_search'],
  ['https://cafe.naver.com.attacker.invalid','','other'],['','','direct'],
  ['', '?utm_source=naver&utm_medium=cafe','naver_cafe'],['','?utm_source=naver_blog','naver_blog'],
  ['https://blog.naver.com','?utm_source=google','google'],
])('네이버 상세 유입과 외부 채널을 구분한다 %s %s',(ref,query,channel)=>{
  expect(channelOf(ref,query)).toBe(channel);
  if(channel.startsWith('naver_')) expect(srcOf(ref,query)).toBe('naver');
});

let storage: Map<string,string>;
const send = vi.fn();
beforeEach(()=>{
  storage = new Map();
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(start);
  vi.stubGlobal('crypto',webcrypto);
  vi.stubGlobal('navigator',{});
  vi.stubGlobal('window',{location:{search:'?token=private'}});
  vi.stubGlobal('document',{referrer:'https://cafe.naver.com/a'});
  vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)});
  vi.stubGlobal('fetch',send.mockReset().mockResolvedValue({ok:true}));
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()});
it('화면 재방문은 순서에 남기고 같은 브라우저의 재방문과 만료를 구분한다',async()=>{
  const {recordVisit,orderVisit} = await import('../visit-client');
  recordVisit({kind:'home'});
  const first=orderVisit()!;
  recordVisit({kind:'reading'});
  recordVisit({kind:'home'});
  expect(orderVisit()).toEqual({...first,seq:3});
  expect(send).toHaveBeenCalledTimes(3);
  expect(send.mock.calls[0][1].body).not.toContain('private');
  vi.setSystemTime(start+IDLE);
  const next=orderVisit()!;
  expect(next.visitor).toBe(first.visitor);
  expect(next.session).not.toBe(first.session);
  expect(next.channel).toBe('direct');
  vi.setSystemTime(start+LIFE);
  recordVisit({kind:'report'});
  expect(orderVisit()?.visitor).not.toBe(first.visitor);
});
it('운영자, 분석 거부 및 저장소 차단 시 경로와 결제를 연결하지 않는다',async()=>{
  const {recordVisit,orderVisit,OPT_OUT} = await import('../visit-client');
  for(const key of [OPT_OUT,'nv:skip']) {
    storage.set(key,'1');recordVisit({kind:'home'});expect(orderVisit()).toBeUndefined();storage.clear();
  }
  vi.stubGlobal('localStorage',undefined);
  recordVisit({kind:'home'});
  expect(orderVisit()).toBeUndefined();
  expect(send).not.toHaveBeenCalled();
});
