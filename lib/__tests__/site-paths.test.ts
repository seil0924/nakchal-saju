import {it,expect,vi,afterEach} from 'vitest';
import {webcrypto} from 'node:crypto';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import VisitorsReport from '@/app/admin/visitors/VisitorsReport';
import {destination} from '../site-clicks';
import {parseScreen,IDLE} from '../visit';
import {aggregateVisitors} from '../admin-visitors';
import {fingerprint} from '../visit-server';
import {allPaths,blogSessions,byClick,groupPaths} from '../admin-blog';

const base='https://nakchalsaju.com';
it('대상 서비스와 공개된 상품 코드만 사용하고 민감한 링크 값은 제거한다',()=>{
  expect(destination('/reading?cat=sajeong&name=private',base)).toBe('read_sajeong');
  expect(destination('/product/daepyo',base)).toBe('product_daepyo');
  expect(destination('/report/private?t=secret',base)).toBe('go_report');
  expect(destination('/admin/visitors',base)).toBeUndefined();
  expect(destination('/reading?cat=constructor',base)).toBe('go_reading');
  expect(destination('mailto:secret@example.org',base)).toBe('contact_link');
  expect(destination('https://outside.invalid?q=secret',base)).toBe('external');
  expect(parseScreen({kind:'report',action:'pdf',slug:'secret',email:'private'})).toEqual({kind:'report',action:'pdf'});
  expect(parseScreen({kind:'home',action:'go_private'})).toBeNull();
});
const start=Date.now()-2*IDLE;
function row(seq:number,channel:string,details:object) {
  return {created_at:new Date(start+seq*100).toISOString(),slug:JSON.stringify({
    seq,channel,visitor:'a'.repeat(32),session:fingerprint(channel),...details,
  })};
}
const data={...aggregateVisitors([
  row(1,'google',{screen:{kind:'home'}}),
  row(2,'google',{screen:{kind:'home',action:'go_ceo'}}),
  row(3,'google',{screen:{kind:'ceo'}}),
  row(4,'google',{screen:{kind:'ceo',action:'run_free'}}),
  row(5,'google',{screen:{kind:'ceo',action:'entry_result'}}),
  row(6,'kakao',{screen:{kind:'reading'}}),
  row(7,'kakao',{screen:{kind:'reading',action:'run_free'}}),
  row(8,'kakao',{order:fingerprint('private')}),
],[{payment_id:'private',status:'paid',amount:12345,item:'검증 상품',paid_at:new Date(start+1000).toISOString()}],start),
paidReady:true,since:new Date(start).toISOString()};
it('다른 유입처로 재방문한 같은 브라우저에서 주문·이탈·클릭을 섞지 않는다',()=>{
  const paths=allPaths(data.people,true);
  expect(blogSessions(data.people,true)).toHaveLength(0);
  const groups=groupPaths(paths,p=>p.s.channel);
  expect(groups.find(g=>g.name==='google')).toMatchObject({visits:1,exits:1,clicks:2,amount:0});
  expect(groups.find(g=>g.name==='kakao')).toMatchObject({visits:1,exits:0,paid:1,amount:12345});
  const clicks=byClick(paths,s=>s.kind);
  expect(clicks).toContainEqual(['ceo → 무료 결과 확인',{hits:1,visits:1,paid:0}]);
  expect(clicks).toContainEqual(['reading → 무료 결과 확인',{hits:1,visits:1,paid:1}]);
  const render=(source:string,state:string)=>renderToStaticMarkup(React.createElement(VisitorsReport,{data,days:7,filters:{source,state}}));
  expect(render('google','exit')).toContain('진행 · 첫 결과 표시');
  expect(render('google','exit')).not.toContain('검증 상품');
  expect(render('kakao','paid')).toContain('검증 상품');
  expect(render('kakao','paid')).not.toContain('진행 · 첫 결과 표시');
});
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();vi.resetModules()});
it.each([['','direct'],['?utm_source=google','google'],['?utm_source=naver_cafe','naver_cafe'],['?utm_source=kakao','kakao'],['?utm_source=instagram','instagram']])(
  '블로그 외 방문에서도 클릭을 기록하고 분석 거부 및 만료를 처리한다 %s',async(search,channel)=>{
    const m=new Map<string,string>();
    const fetch=vi.fn().mockResolvedValue({});
    vi.useFakeTimers();vi.setSystemTime(start);
    vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('navigator',{});
    vi.stubGlobal('window',{location:{search}});vi.stubGlobal('document',{referrer:''});
    vi.stubGlobal('localStorage',{getItem:(k:string)=>m.get(k),setItem:(k:string,v:string)=>m.set(k,v)});
    vi.stubGlobal('fetch',fetch);
    const {recordVisit,recordAction,orderVisit,OPT_OUT}=await import('../visit-client');
    recordVisit({kind:'home'});recordAction('go_ceo');
    const v=orderVisit()!;
    expect(v).toMatchObject({seq:2,channel});
    expect(JSON.parse(fetch.mock.calls[1][1].body).screen.action).toBe('go_ceo');
    vi.resetModules();
    vi.stubGlobal('document',{referrer:'https://preview.example/more'});
    vi.stubGlobal('window',{location:{search:'',origin:'https://preview.example'}});
    const nextPage=await import('../visit-client');
    nextPage.recordVisit({kind:'tool',slug:'myeongdang'});
    expect(nextPage.orderVisit()?.session).toBe(v.session);
    expect(nextPage.orderVisit()?.channel).toBe(channel);
    vi.setSystemTime(start+IDLE);
    recordAction('run_free');
    expect(orderVisit()?.session).not.toBe(v.session);
    expect(orderVisit()?.channel).toBe('direct');
    m.set(OPT_OUT,'1');recordAction('go_ceo');
    m.delete(OPT_OUT);vi.stubGlobal('navigator',{globalPrivacyControl:true});recordAction('run_free');
    expect(fetch).toHaveBeenCalledTimes(5);
  });
