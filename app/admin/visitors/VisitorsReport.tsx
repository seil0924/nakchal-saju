import React from 'react';
import OwnerInsights from './OwnerInsights';
import { type getVisitors } from '@/lib/admin-visitors';
import { allPaths, groupPaths, stats, type Path } from '@/lib/admin-blog';
import { kstStamp } from '@/lib/admin-format';
import { CHANNEL, type Channel } from '@/lib/visit';
import { describe, PathInsights, screen } from './PathInsights';

export type Filters = {days?:string; source?:string; state?:string; page?:string};
type Props = {days:1|7|28; filters:Filters; data:Awaited<ReturnType<typeof getVisitors>>};
const n = (v:number) => v.toLocaleString('ko-KR');
const rate = (value:number,total:number) => total ? (100*value/total).toFixed(1) + '%' : '—';
const states = {all:'전체',exit:'이탈 추정',recent:'최근 활동',paid:'결제 완료',open:'주문 후 미결제',browse:'주문 전'};
const labels={...states,unknown:'결제 확인 불가'};
function Route({paths}:{paths:Path[]}) {
  const latest=paths[0], s=latest.s;
  const amount=paths.reduce((sum,p)=>sum+p.s.sales.reduce((v,x)=>v+x.amount,0),0);
  return <details className="vr-route">
    <summary>
      <span className="vr-when">{kstStamp(new Date(s.last).toISOString())}</span>{' '}
      <b>{CHANNEL[s.channel]}</b> → {screen(s.first)}
      {s.flow.length>1 && <> → {describe(s.flow.at(-1)!)}</>}
      {paths.length>1 && <span className="vr-repeat"> · 조건에 맞는 방문 {paths.length}회</span>}
      <span className={'vr-status '+(latest.status==='exit'?'open':latest.status)}>
        {paths.length>1?'최근 방문 · ':''}{labels[latest.status]}
      </span>
      {amount>0 && <b className="vr-current"> · 합계 {n(amount)}원</b>}
    </summary>
    {[...paths].reverse().map(({s,post,status},i)=><div key={i} className="vr-session">
      <b>{CHANNEL[s.channel]} · {screen(s.first)} · {labels[status]}</b>
      {s.post && <p>{post.title} · {post.date}</p>}
      <ol>{s.flow.map((item,j)=><li key={j} className={'sale' in item?'vr-sale':''}>
        <time>{kstStamp(item.at)}</time><span>{describe(item)}</span>
      </li>)}</ol>
    </div>)}
  </details>;
}

export default function VisitorsReport({data,days,filters}:Props) {
  const ready=!!data?.paidReady;
  const all=allPaths(data?.people??[],ready);
  const channels=groupPaths(all,p=>p.s.channel);
  const source=typeof filters.source==='string' && Object.prototype.hasOwnProperty.call(CHANNEL,filters.source)
    ? filters.source as Channel : undefined;
  const paths=source?all.filter(p=>p.s.channel===source):all;
  const total=stats(paths);
  const landings=groupPaths(paths,p=>screen(p.s.first));
  const state=ready && typeof filters.state==='string' && Object.prototype.hasOwnProperty.call(states,filters.state)
    ? filters.state as keyof typeof states : 'all';
  const groups=new Map<number,Path[]>();
  for(const p of paths) {
    const match=state==='all' || p.status===state || (state==='open' && p.s.orders && !p.s.sales.length)
      || (state==='browse' && !p.s.orders);
    if(!match) continue;
    const list=groups.get(p.browser)??[];
    list.push(p);
    groups.set(p.browser,list);
  }
  const selected=[...groups.values()];
  const size=25;
  const pages=Math.max(1,Math.ceil(selected.length/size));
  const page=Math.max(1,Math.min(pages,parseInt(filters.page||'1',10)||1));
  const href=(from=source||'',view=state,num=1,d:number=days)=>
    '?days='+d+(from?'&source='+from:'')+(view==='all'?'':'&state='+view)+(num>1?'&page='+num:'');
  function table(rows:ReturnType<typeof groupPaths>,byChannel=false) {
    return <div className="vr-scroll"><table>
      <thead><tr>{[byChannel?'유입처':'첫 화면','순방문자','방문','클릭','이탈 추정','주문자','결제자','전환율','결제액'].map(t=><th key={t}>{t}</th>)}</tr></thead>
      <tbody>{rows.map(r=><tr key={r.name} className={byChannel && r.name===source?'vr-selected':''}>
        <td>{byChannel?<a href={href(r.name,'all')}>{CHANNEL[r.name as Channel]}</a>:r.name}</td>
        <td data-label="순방문자">{n(r.visitors)}</td><td data-label="방문">{n(r.visits)}</td>
        <td data-label="클릭">{n(r.clicks)}</td><td data-label="이탈 추정">{ready?n(r.exits):'—'}</td>
        <td data-label="주문자">{n(r.ordered)}</td><td data-label="결제자">{ready?n(r.buyers):'—'}</td>
        <td data-label="전환율">{ready?rate(r.buyers,r.visitors):'—'}</td>
        <td data-label="결제액">{ready?n(r.amount)+'원':'—'}</td>
      </tr>)}</tbody>
    </table>{!rows.length&&<div className="empty">이 기간에 기록된 방문이 없습니다.</div>}</div>;
  }
  return <div className="visitors">
    <div className="atop">
      <div><h1>방문자와 클릭·이탈 경로</h1><div className="sub">한국시간 기준 · 주문을 만든 방문의 유입처에 결제를 집계합니다</div></div>
      <nav aria-label="집계 기간">{[1,7,28].map(d=><a key={d} href={href(source,state,1,d)} aria-current={days===d?'page':undefined}>{d===1?'오늘':'최근 '+d+'일'}</a>)}</nav>
    </div>
    {!data ? <div className="abody"><div className="acard empty">방문 기록을 불러오지 못했습니다. 기간을 줄이거나 잠시 후 다시 시도해 주세요.</div></div> :
    <div className="abody">
      {!ready && <p role="alert">결제 내역을 확인하지 못해 결제와 이탈 수치를 표시하지 않습니다.</p>}
      <p className="vr-filter">{source?<><b>{CHANNEL[source]}에서 들어온 방문</b> · <a href={href('','all')}>전체 유입처 보기</a></>:<b>전체 유입처</b>}　<a href={'/admin/blog?days='+days}>블로그 글별 성과 보기 →</a></p>
      <div className="kpis">
        {[
          ['순방문자',n(total.visitors)+'명','방문 '+n(total.visits)+'회'],
          ['버튼·링크 클릭',n(total.clicks)+'회','클릭한 방문 '+n(total.clicked)+'회'],
          ['이탈 추정',ready?n(total.exits)+'회':'—',ready?'방문 중 '+rate(total.exits,total.visits)+' · 최근 활동 '+total.recent+'회 제외':'원장 확인 불가'],
          ['결제 전환율',ready?rate(total.buyers,total.visitors):'—',ready?n(total.buyers)+'명 · '+n(total.purchases)+'건 · '+n(total.amount)+'원':'원장 확인 불가'],
        ].map(([title,value,detail])=><div className="kpi" key={title}><div className="k">{title}</div><div className="v">{value}</div><div className="dl mut">{detail}</div></div>)}
      </div>
      <section className="acard vr-wide"><div className="h"><h2>유입처별 비교</h2><span>유입처를 누르면 해당 방문의 상세 기록만 볼 수 있습니다</span></div>{table(channels,true)}</section>
      <p className="vr-note">같은 브라우저는 기간 중 한 명으로 셉니다. 다른 유입처로 다시 들어오면 각 유입처에 한 명씩 잡힐 수 있습니다. 전환율은 결제자 ÷ 순방문자입니다.
        {ready && <> 환불·0원·점검 결제는 제외합니다. 전체 결제 중 경로 미연결 {n(data.unlinked)}건은 전환율에 포함하지 않습니다.</>}
      </p>
      <section className="acard vr-wide"><div className="h"><h2>어떤 화면으로 들어왔나요?</h2><span>{source?CHANNEL[source]:'전체 유입처'}</span></div>{table(landings)}</section>
      <OwnerInsights paths={paths} ready={ready}/>
      <PathInsights paths={paths} ready={ready}/>
      <p className="vr-note">30분 이상 활동 기록이 없고 연결된 결제가 없는 방문을 이탈로 추정합니다. 이탈 직전 행동은 마지막 기록이며 이탈 이유는 알 수 없습니다. 버튼별 결제는 해당 버튼을 누른 방문 중 결제한 방문 수입니다.</p>
      <section className="acard" id="paths">
        <div className="h"><h2>방문자별 이동 순서</h2><span>최근 활동순 · 행을 열면 방문별 클릭과 결제 시각이 표시됩니다</span></div>
        {ready&&<nav aria-label="방문 상태">{(Object.keys(states) as (keyof typeof states)[]).map(k=><a key={k} href={href(source,k)+'#paths'} aria-current={k===state?'page':undefined}>{states[k]}</a>)}</nav>}
        {selected.slice((page-1)*size,page*size).map((list,i)=><Route key={i} paths={list}/>)}
        {!selected.length && <div className="empty">이 조건에 해당하는 방문 기록이 없습니다.</div>}
        {pages>1&&<nav aria-label="방문자 목록">{page>1&&<a href={href(source,state,page-1)+'#paths'}>이전</a>}{page} / {pages}{page<pages&&<a href={href(source,state,page+1)+'#paths'}>다음</a>}</nav>}
      </section>
      <p className="vr-note">수집 시작 전 클릭은 복원할 수 없습니다. 분석 거부·저장소 차단·관리자 기기는 제외되며 유입처 정보가 없으면 직접 방문으로 표시됩니다. 주문 후 미결제에는 승인 확인 중이거나 환불된 주문도 포함될 수 있습니다. <a href="/admin/funnel">상품별 구매 단계 보기 →</a></p>
    </div>}
  </div>;
}
