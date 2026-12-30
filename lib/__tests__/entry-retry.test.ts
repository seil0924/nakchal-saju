import {webcrypto} from 'node:crypto';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {aggregateVisitors} from '../admin-visitors';
import type {Screen,Visit} from '../visit';

const pending='nv:entry-pending';
const now=Date.parse('2026-12-30T08:00:00Z');
const response=(status=200,body={ok:true} as {ok:boolean;skipped?:boolean})=>({
  status,ok:status>=200&&status<300,json:async()=>body,
});
const send=vi.fn<(url:string,init:RequestInit)=>Promise<ReturnType<typeof response>>>();
function requests(){
  return send.mock.calls.map(([url,init])=>{
    expect(url).toBe('/api/visit');
    return JSON.parse(String(init.body)) as {visit:Visit;screen:Screen};
  });
}
function storage(){
  const map=new Map<string,string>();
  return {getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>map.set(key,value),
    removeItem:(key:string)=>map.delete(key)};
}
beforeEach(()=>{
  vi.useFakeTimers().setSystemTime(now);
  vi.stubGlobal('window',{location:{origin:'https://local.invalid',search:'',hash:''}});
  vi.stubGlobal('document',{referrer:''});
  vi.stubGlobal('navigator',{});
  vi.stubGlobal('crypto',webcrypto);
  vi.stubGlobal('localStorage',storage());
  vi.stubGlobal('sessionStorage',storage());
  vi.stubGlobal('fetch',send.mockReset().mockResolvedValue(response()));
});
afterEach(()=>{
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('첫 화면 전송 확인과 재시도',()=>{
  it.each([
    ['저장 성공',response()],['수집 제외',response(200,{ok:true,skipped:true})],
    ['잘못된 요청',response(400,{ok:false})],
  ] as const)('%s이면 대기 기록을 지우고 다시 보내지 않는다',async(_,reply)=>{
    const {recordVisit}=await import('../visit-client');
    send.mockResolvedValueOnce(reply);
    recordVisit({kind:'home'});
    await vi.advanceTimersByTimeAsync(60000);
    expect(requests()).toHaveLength(1);
    expect(sessionStorage.getItem(pending)).toBeNull();
  });

  it('503과 통신 실패 후에도 처음 화면·키·순번을 그대로 보내고 다음 행동 순번을 보존한다',async()=>{
    const {recordVisit,recordAction,orderVisit}=await import('../visit-client');
    send.mockResolvedValueOnce(response(503,{ok:false}));
    recordVisit({kind:'product',slug:'daepyo'});
    await vi.advanceTimersByTimeAsync(0);
    recordAction('birth_start');
    send.mockRejectedValueOnce(new TypeError('offline'));
    await vi.advanceTimersByTimeAsync(1199);
    expect(requests().map(e=>e.visit.seq)).toEqual([1,2]);
    await vi.advanceTimersByTimeAsync(1);
    expect(requests().map(e=>e.visit.seq)).toEqual([1,2,1]);
    await vi.advanceTimersByTimeAsync(3999);
    expect(send).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(sessionStorage.getItem(pending)).toBeNull();
    expect(orderVisit()?.seq).toBe(2);
    recordVisit({kind:'home'});
    const rows=requests();
    expect(rows.map(e=>e.visit.seq)).toEqual([1,2,1,1,3]);
    expect(rows[0].screen).toMatchObject({kind:'product',slug:'daepyo',first:true,setGuide:true});
    expect(rows[2]).toEqual(rows[0]);
    expect(rows[3]).toEqual(rows[0]);
    expect(rows[4].screen.first).toBe(false);
  });

  it('장애가 계속되어도 최초 전송 포함 세 번에서 멈춘다',async()=>{
    const {recordVisit}=await import('../visit-client');
    send.mockRejectedValue(new TypeError('offline'));
    recordVisit({kind:'home'});
    await vi.advanceTimersByTimeAsync(90000);
    const [first]=requests();
    expect(requests()).toEqual([first,first,first]);
    expect(sessionStorage.getItem(pending)).toBeNull();
  });

  it('수집 거부 설정이 생기면 대기 중 재시도와 후속 화면을 모두 중단한다',async()=>{
    const {recordVisit,OPT_OUT}=await import('../visit-client');
    send.mockResolvedValueOnce(response(503,{ok:false}));
    recordVisit({kind:'home'});
    await vi.advanceTimersByTimeAsync(0);
    expect(sessionStorage.getItem(pending)).not.toBeNull();
    localStorage.setItem(OPT_OUT,'1');
    recordVisit({kind:'product',slug:'strategy'});
    await vi.advanceTimersByTimeAsync(60000);
    expect(send).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(pending)).toBeNull();
  });

  it.each([false,true])('새로고침하면 탭에 보관한 첫 화면만 재시도한다 · 60초 만료 %s',async expired=>{
    const client=await import('../visit-client');
    send.mockRejectedValueOnce(new TypeError('lost response'));
    client.recordVisit({kind:'home'});
    await vi.advanceTimersByTimeAsync(0);
    expect(JSON.parse(sessionStorage.getItem(pending)!)).toMatchObject({attempts:1,visit:{seq:1}});
    expect(localStorage.getItem(pending)).toBeNull();
    // 새 문서에는 이전 타이머와 모듈 상태가 없고 같은 탭의 저장소만 남는다.
    vi.clearAllTimers();
    vi.resetModules();
    vi.setSystemTime(now+(expired?60000:500));
    const reloaded=await import('../visit-client');
    reloaded.recordVisit({kind:'product',slug:'strategy'});
    await vi.advanceTimersByTimeAsync(60000);
    const rows=requests();
    expect(rows.map(e=>e.visit.seq)).toEqual(expired?[1,2]:[1,1,2]);
    if(!expired)expect(rows[1]).toEqual(rows[0]);
    expect(rows.at(-1)).toMatchObject({visit:{...rows[0].visit,seq:2},screen:{kind:'product',first:false}});
    expect(sessionStorage.getItem(pending)).toBeNull();
  });
});

it('관리자 방문 경로는 재전송된 첫 화면만 한 번 세고 실제 재열람과 마지막 행동 시각은 유지한다',()=>{
  const row=(seconds:number,seq:number,screen:Screen)=>({
    created_at:new Date(now+seconds*1000).toISOString(),
    slug:JSON.stringify({visitor:'a'.repeat(32),session:'b'.repeat(32),channel:'direct',seq,screen}),
  });
  const first:Screen={kind:'home',first:true,release:'v4',setGuide:true};
  const {people}=aggregateVisitors([row(5,1,first),row(2,3,{kind:'home'}),
    row(1,2,{kind:'home',action:'birth_start'}),row(0,1,first)],[],now);
  expect(people).toHaveLength(1);
  expect(people[0].sessions).toHaveLength(1);
  const [session]=people[0].sessions;
  expect(session.start).toBe(now);
  expect(session.last).toBe(now+2000);
  expect(session.flow.map(s=>'screen' in s?s.screen.action??s.screen.kind:'order')).toEqual(['home','birth_start','home']);
  expect(aggregateVisitors([row(0,1,first),row(5,1,first)],[],now+1000).people).toHaveLength(0);
});
