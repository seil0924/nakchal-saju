import { afterEach,expect,it,vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BlogReport from '@/app/admin/blog/BlogReport';
import { aggregateVisitors } from '../admin-visitors';
import { blogPost } from '../blog-events';
import { posts } from '../blog-posts';
import { byClick,blogSessions,stats,groupPaths,lastPage } from '../admin-blog';
import { fingerprint } from '../visit-server';
import { IDLE,parseVisit,parseScreen } from '../visit';

const search='?utm_source=naver_blog&utm_medium=blog&utm_campaign=md2701&utm_content=';
const visit={visitor:'a'.repeat(32),session:'b'.repeat(32),channel:'naver_blog',seq:1,post:'spot01',via:'kakao'};
const screen={kind:'tool',slug:'myeongdang'} as const;
const now=Date.now();
const at=(n:number)=>new Date(now+n).toISOString();
const row=(seq:number,event:object,post='spot01',ms=-IDLE-1000)=>({
  created_at:at(ms+seq),slug:JSON.stringify({...visit,session:fingerprint(post),post,seq,...event}),
});
const payment={payment_id:'private_1',paid_at:at(-400),status:'paid',amount:9900,item:'개운 명당'};
const rows=[
  row(1,{screen}),row(3,{screen:{...screen,action:'top_cta'}}),row(2,{screen:{...screen,action:'top_cta'}}),
  row(4,{screen:{...screen,action:'checkout_open'}}),row(4,{order:fingerprint(payment.payment_id)}),
  row(1,{screen},'spot02'),row(2,{screen:{...screen,action:'visit_date'}},'spot02'),
  row(3,{order:fingerprint('cancelled')},'spot02'),
  row(1,{screen},'spot42',-100),
];
const data={...aggregateVisitors(rows,[payment,{...payment,payment_id:'cancelled',status:'refunded'}],now-IDLE*2),paidReady:true,since:at(-IDLE*2)};
it('등록한 글과 동작만 허용하고 검색어, 위치와 위조한 결제는 버린다',()=>{
  const jan=posts.filter(p=>p.id.startsWith('spot'));
  expect(new Set(jan.map(p=>p.id)).size).toBe(42);
  for(const p of jan) expect(blogPost(search+p.id,'')).toBe(p.id);
  expect(blogPost('?utm_source=naver_blog','#spot='+encodeURIComponent('팔공산 갓바위'))).toBe('dec01');
  expect(blogPost(search+'spot43','#spot=칠장사')).toBeUndefined();
  expect(blogPost(search.replace('md2701','unknown')+'spot01','')).toBeUndefined();
  expect(parseVisit({...visit,post:'private'})).toBeNull();
  expect(parseVisit({...visit,via:'private'})).toBeNull();
  expect(parseVisit({...visit,channel:'direct'})).toBeNull();
  expect(parseScreen({...screen,action:'paid'})).toBeNull();
  expect(parseScreen({...screen,action:'constructor'})).toBeNull();
  expect(parseScreen({kind:'tool',slug:'secret',action:'wish',lat:36,birth:'19800101'})).toEqual({kind:'tool',action:'wish'});
});
it('글별로 같은 브라우저의 방문과 주문을 분리하고, 반복 클릭과 자동 노출을 구분한다',()=>{
  const paths=blogSessions(data.people,true,now);
  expect(stats(paths)).toEqual({visitors:1,buyers:1,ordered:1,visits:3,clicked:2,clicks:3,orders:2,exits:1,recent:1,paid:1,purchases:1,amount:9900});
  expect(byClick(paths)[0]).toEqual(['top_cta',{hits:2,visits:1,paid:1}]);
  expect(groupPaths(paths,x=>x.post.id).find(g=>g.name==='spot02')).toMatchObject({paid:0,exits:1,amount:0});
  expect(lastPage(paths.find(p=>p.status==='exit')!.s)).toEqual(screen);
  expect(stats(blogSessions(data.people,false,now)).exits).toBe(0);
  expect(stats(blogSessions(data.people,true,now+IDLE)).exits).toBe(2);
});
it('목록과 글 상세에 승인 금액, 이동 순서, 출처를 표시하되 식별 키를 숨긴다',()=>{
  const render=(filters:object,ready=true)=>renderToStaticMarkup(createElement(BlogReport,{data:{...data,paidReady:ready},filters,days:7}));
  const html=render({sort:'amount'});
  for(const x of ['9,900원','카카오','33.3%','명당 1위 주문 확인','spot42']) {
    expect(html).toContain(x);
  }
  expect(html).not.toContain(fingerprint('private_1'));
  expect(html).not.toContain(visit.visitor);
  const detail=render({post:'spot02',state:'exit'});
  expect(detail).toContain('내 생년월일로 방문일 찾기');
  expect(detail).not.toContain('9,900원');
  expect(render({post:'spot02'},false)).toContain('결제 원장을 읽지 못해');
});

afterEach(()=>{vi.unstubAllGlobals();vi.resetModules();});
it('같은 채널의 두 글을 별도 탭에서 열어도 구매는 그 탭의 글에 연결한다',async()=>{
  function storage() {
    const m=new Map<string,string>();
    return {getItem:(k:string)=>m.get(k),setItem:(k:string,v:string)=>m.set(k,v)};
  }
  const a=storage(),b=storage(),local=storage(),fetch=vi.fn().mockResolvedValue({});
  vi.stubGlobal('window',{location:{search:search+'spot01',hash:'#spot=secret'}});
  vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('navigator',{});
  vi.stubGlobal('document',{referrer:'https://m.blog.naver.com/post?name=secret'});
  vi.stubGlobal('localStorage',local);vi.stubGlobal('sessionStorage',a);vi.stubGlobal('fetch',fetch);
  const one=await import('../visit-client');
  one.recordVisit(screen);one.recordAction('visit_date');
  const first=one.orderVisit()!;
  expect(first).toMatchObject({post:'spot01',via:'naver_blog',seq:2});
  vi.resetModules();vi.stubGlobal('sessionStorage',b);
  window.location.search=search+'spot02';
  const two=await import('../visit-client');
  two.recordVisit(screen);
  expect(two.orderVisit()?.session).not.toBe(first.session);
  expect(two.orderVisit()?.post).toBe('spot02');
  vi.stubGlobal('sessionStorage',a);
  window.location.search='';
  one.recordVisit({kind:'reading'});one.recordAction('checkout_open');
  expect(one.orderVisit()).toEqual({...first,seq:4});
  expect(JSON.stringify(fetch.mock.calls)).not.toContain('secret');
  local.setItem(one.OPT_OUT,'1');
  one.recordAction('wish');expect(one.orderVisit()).toBeUndefined();
  expect(fetch).toHaveBeenCalledTimes(5);
});
