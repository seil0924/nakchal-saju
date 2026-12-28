import React from 'react';
import { type Activity, type getVisitors } from '@/lib/admin-visitors';
import { type Screen } from '@/lib/visit';
import { actions, isClick } from '@/lib/blog-events';
import { posts } from '@/lib/blog-posts';
import { blogSessions, byClick, groupPaths, lastPage, postIndex, stats, type Path } from '@/lib/admin-blog';
import { kstStamp } from '@/lib/admin-format';
import { pageOf } from '../views/page-name';

export type Filters={days?:string;post?:string;state?:string;page?:string;sort?:string};
type Props={days:1|7|28;filters:Filters;data:Awaited<ReturnType<typeof getVisitors>>};
const n=(v:number)=>v.toLocaleString('ko-KR');
const pct=(a:number,b:number)=>b?(100*a/b).toFixed(1)+'%':'—';
const screen=(s:Screen)=>pageOf(s.kind,s.slug??null).name;
const states={all:'전체',exit:'이탈 추정',recent:'최근 활동',paid:'결제 완료',unknown:'결제 확인 불가'};
function describe(e:Activity) {
  if('sale' in e) return '결제 완료 · '+e.sale.item+' '+n(e.sale.amount)+'원';
  if('order' in e) return '서버 주문 생성';
  const a=e.screen.action;
  return a ? (isClick(a)?'클릭 · ':'진행 · ')+actions[a] : '화면 · '+screen(e.screen);
}
function end(p:Path) {
  const final=p.s.flow.at(-1);
  const page=screen(lastPage(p.s));
  return final && !('screen' in final && !final.screen.action) ? page+' → '+describe(final) : page;
}
function List({title,rows,empty}:{title:string;rows:[string,string][];empty:string}) {
  return <section className="acard"><div className="h"><h2>{title}</h2></div>
    {!rows.length?<div className="empty">{empty}</div>:<ul className="blog-list">
      {rows.map(([label,value])=><li key={label}><span>{label}</span><strong>{value}</strong></li>)}
    </ul>}
  </section>;
}
export default function BlogReport({data,days,filters}:Props) {
  const ready=!!data?.paidReady;
  const all=blogSessions(data?.people??[],ready);
  const current=postIndex.get(filters.post||'');
  const paths=current?all.filter(p=>p.post===current):all;
  const total=stats(paths);
  const state=ready && ['exit','recent','paid'].includes(filters.state||'')?filters.state:'all';
  const filtered=state==='all'?paths:paths.filter(p=>p.status===state);
  const pages=Math.max(1,Math.ceil(filtered.length/20));
  const page=Math.min(pages,Math.max(1,parseInt(filters.page||'1',10)||1));
  const sorts={visits:'방문순',clicks:'클릭순',...(ready && {exits:'이탈순',amount:'매출순'}),date:'글 순서'};
  const sort=Object.prototype.hasOwnProperty.call(sorts,filters.sort||'')?filters.sort as keyof typeof sorts:'visits';
  const link=(post=current?.id||'',period=days,view='all',num=1,by=sort)=>
    '?days='+period+(post?'&post='+post:'')+'&sort='+by+(view==='all'?'':'&state='+view)+(num>1?'&page='+num:'');
  const byPost=new Map(groupPaths(all,p=>p.post.id).map(r=>[r.name,r]));
  const rows=posts.map(post=>({post,...(byPost.get(post.id)??stats([]))}));
  if(sort!=='date') rows.sort((a,b)=>b[sort]-a[sort] || b.visits-a.visits);
  const exits=groupPaths(paths.filter(p=>p.status==='exit'),end);
  const metrics=[
    ['방문',n(total.visits)+'회','순방문 브라우저 '+n(total.visitors)+'개'],
    ['클릭한 방문',n(total.clicked)+'회','총 '+n(total.clicks)+'회 클릭 · '+pct(total.clicked,total.visits)],
    ['이탈 추정',ready?n(total.exits)+'회':'—',ready?'최근 활동 '+n(total.recent)+'회 제외':'원장 확인 불가'],
    ['결제 전환율',ready?pct(total.paid,total.visits):'—',ready?n(total.purchases)+'건 · '+n(total.amount)+'원':'원장 확인 불가'],
  ];
  const steps:[string,number][]=[
    ['방문',total.visits],['주요 버튼 클릭',total.clicked],
    ['무료 결과',paths.filter(p=>p.events.includes('free_result')).length],
    ['유료 미리보기',paths.filter(p=>p.events.includes('preview_view')).length],
    ['주문창 열림',paths.filter(p=>p.events.includes('checkout_open')).length],
    ['주문 생성',total.orders],...(ready?[['결제 완료',total.paid] as [string,number]]:[]),
  ];
  const visits=(v:number)=>n(v)+'회';
  const detail=(r:ReturnType<typeof stats>)=>visits(r.visits)+(ready?' · 결제 '+r.paid+'회':'');
  return <div className="visitors blog-report">
    <div className="atop"><div><h1>블로그 글별 성과</h1><div className="sub">네이버 블로그 링크로 들어온 방문 · 한국시간 기준 · 기간 중 활동한 방문</div></div>
      <nav aria-label="집계 기간">{([1,7,28] as const).map(d=><a key={d} aria-current={days===d?'page':undefined} href={link(current?.id,d)}>{d===1?'오늘':'최근 '+d+'일'}</a>)}</nav>
    </div>
    {!data?<div className="abody"><p className="acard empty">방문 기록을 불러오지 못했습니다. 기간을 줄이거나 잠시 후 다시 시도해 주세요.</p></div>:
    <div className="abody">
      {!ready&&<p role="alert">결제 원장을 읽지 못해 이탈·결제·매출을 표시하지 않습니다.</p>}
      {current?<section className="blog-current"><p><a href={link('')+'#articles'}>← 전체 글 비교</a>　{current.date} · {current.id}</p><h2>{current.title}</h2></section>:
        <p className="vr-note">글 제목을 누르면 해당 글의 유입처와 클릭, 마지막 행동, 결제 내역을 볼 수 있습니다. <a href={'/admin/visitors?days='+days}>전체 유입처 보기</a></p>}
      <div className="kpis">{metrics.map(([k,v,desc])=><div key={k} className="kpi"><div className="k">{k}</div><div className="v">{v}</div><div className="dl mut">{desc}</div></div>)}</div>
      {!current&&<section className="acard" id="articles">
        <div className="h"><h2>어떤 글이 결제로 이어졌나요?</h2><span>1월 42편 · 기존 글 추정 9편 · 글 미확인</span></div>
        <nav aria-label="글 정렬">{Object.entries(sorts).map(([k,title])=><a key={k} aria-current={sort===k?'page':undefined} href={link('',days,'all',1,k as keyof typeof sorts)+'#articles'}>{title}</a>)}</nav>
        <div className="vr-scroll"><table><thead><tr>{['글 제목','방문','클릭','이탈 추정','주문 방문','결제 방문','전환율','결제액'].map(x=><th key={x}>{x}</th>)}</tr></thead>
          <tbody>{rows.map(r=><tr key={r.post.id}>
            <td><small>{r.post.date} · {r.post.place}</small><a href={link(r.post.id)}>{r.post.title}</a></td>
            <td data-label="방문">{n(r.visits)}</td><td data-label="클릭">{n(r.clicks)}</td>
            <td data-label="이탈 추정">{ready?n(r.exits):'—'}</td><td data-label="주문 방문">{n(r.orders)}</td>
            <td data-label="결제 방문">{ready?n(r.paid):'—'}</td><td data-label="전환율">{ready?pct(r.paid,r.visits):'—'}</td>
            <td data-label="결제액">{ready?n(r.amount)+'원':'—'}</td>
          </tr>)}</tbody></table></div>
      </section>}
      <p className="vr-note">1월은 글별 링크 코드, 12월 일부는 처음 열린 명당으로 추정합니다. 코드가 없고 구분할 수 없는 방문은 글 미확인으로 모읍니다. 유입처는 사이트에 전달된 직전 출처로, 네이버 안에서 글을 찾은 검색어는 알 수 없습니다.</p>
      <section className="acard"><div className="h"><h2>어디까지 진행했나요?</h2><span>전체 방문 중 각 단계에 도달한 비율</span></div>
        <div className="blog-steps">{steps.map(([label,value])=><div key={label}><span>{label}</span>
          <div><i style={{width:total.visits?pct(value,total.visits):'0%'}}/></div>
          <b>{visits(value)} · {pct(value,total.visits)}</b></div>)}</div>
      </section>
      <div className="blog-grid">
        <List title="어디서 링크를 열었나요?" empty="기록된 유입이 없습니다." rows={groupPaths(paths,p=>p.via).map(r=>[r.name,detail(r)])}/>
        <List title="첫 화면" empty="기록된 화면이 없습니다." rows={groupPaths(paths,p=>screen(p.s.first)).map(r=>[r.name,detail(r)])}/>
        <List title="어떤 버튼을 눌렀나요?" empty="기록된 클릭이 없습니다." rows={byClick(paths).map(([a,r])=>[actions[a],n(r.hits)+'회 · 방문 '+r.visits+(ready?' · 결제 '+r.paid:'')])}/>
        <List title="이탈 직전 화면과 행동" empty={ready?'이탈로 추정할 방문이 없습니다.':'결제 원장 확인 불가'} rows={exits.map(r=>[r.name,visits(r.visits)+' · '+pct(r.visits,total.exits)])}/>
      </div>
      <p className="vr-note">30분 동안 추가 기록이 없고 연결된 결제가 없는 방문을 이탈로 추정합니다. 마지막 기록만으로 이탈 이유를 알 수는 없습니다. 버튼별 결제는 해당 버튼을 누른 방문 중 결제한 방문 수입니다. 전환율은 결제한 방문 ÷ 전체 방문입니다. 환불·0원·점검 결제와 경로에 연결되지 않은 결제는 제외합니다.</p>
      <section className="acard" id="paths"><div className="h"><h2>방문별 이동 순서</h2><span>최근 활동순 · 행을 열어 상세 확인</span></div>
        {ready&&<nav aria-label="방문 상태">{(['all','exit','recent','paid'] as const).map(k=><a key={k} href={link(current?.id,days,k)+'#paths'} aria-current={state===k?'page':undefined}>{states[k]}</a>)}</nav>}
        {!filtered.length && <div className="empty">이 조건에 해당하는 방문이 없습니다.</div>}
        {filtered.slice((page-1)*20,page*20).map(({s,post,via,status},i)=><details className="vr-route" key={i}>
          <summary><span className="vr-when">{kstStamp(new Date(s.start).toISOString())}</span> <b>{post.place}</b> · {via} → {describe(s.flow.at(-1)!)}
            <span className={'vr-status '+(status==='paid'?'paid':status==='exit'?'open':'')}>{states[status]}</span></summary>
          <div className="vr-session"><b>{post.title}</b><ol>{s.flow.map((e,j)=><li key={j} className={'sale' in e?'vr-sale':''}><time>{kstStamp(e.at)}</time><span>{describe(e)}</span></li>)}</ol></div>
        </details>)}
        {pages>1&&<nav aria-label="페이지">{page>1&&<a href={link(current?.id,days,state,page-1)+'#paths'}>이전</a>}{page} / {pages}{page<pages&&<a href={link(current?.id,days,state,page+1)+'#paths'}>다음</a>}</nav>}
      </section>
    </div>}
  </div>;
}
