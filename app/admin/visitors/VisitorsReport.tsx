import React from 'react';
import { breakdown, summarize, type getVisitors, type Visitor, type Activity } from '@/lib/admin-visitors';
import { kstStamp } from '@/lib/admin-format';
import { actions } from '@/lib/blog-events';
import { CHANNEL, type Screen, type Channel } from '@/lib/visit';
import { pageOf } from '../views/page-name';

export type Filters = {days?:string; source?:string; state?:string; page?:string};
type Props = {days:1|7|28; filters:Filters; data:Awaited<ReturnType<typeof getVisitors>>};
const n = (value:number) => value.toLocaleString('ko-KR');
const rate = (buyers:number,total:number) => total ? (100*buyers/total).toFixed(1) + '%' : '—';
const screenName = (s:Screen) => pageOf(s.kind,s.slug ?? null).name;
const stamp = (ts:number) => kstStamp(new Date(ts).toISOString());
const states = {all:'전체',paid:'결제 완료',open:'승인 기록 없음',browse:'둘러보기'};
const stage = (person:Visitor) => person.sales.length ? 'paid' : person.orders ? 'open' : 'browse';
function describe(e: Activity) {
  if ('sale' in e) return '결제 완료 · ' + e.sale.item + ' ' + n(e.sale.amount) + '원';
  return 'screen' in e ? (e.screen.action ? actions[e.screen.action] : screenName(e.screen)) : '주문 생성';
}

function Route({person,paidReady}:{person:Visitor;paidReady:boolean}) {
  const last = person.sessions[person.sessions.length-1];
  const final = last.flow[last.flow.length-1];
  return <details className="vr-route">
    <summary>
      <span className="vr-when">{stamp(person.last)}</span>
      <b>{CHANNEL[person.channel]}</b> → {screenName(person.first)}
      {person.sessions.length > 1 && <span className="vr-repeat"> · {person.sessions.length}회 방문</span>}
      {last.flow.length > 1 && <> → {'sale' in final ? final.sale.item : describe(final)}</>}
      <span className={'vr-status '+(paidReady ? stage(person) : '')}>
        {paidReady ? states[stage(person)] : '결제 확인 불가'}
        {person.sales.length > 0 && ' · ' + n(person.sales.reduce((sum,x)=>sum+x.amount,0)) + '원'}
      </span>
    </summary>
    {person.sessions.map((s,i) => <div key={i} className="vr-session">
      <b>{i+1}번째 방문 · {CHANNEL[s.channel]} {s.post}</b>
      <ol>{s.flow.map((item,j) => <li key={j} className={'sale' in item ? 'vr-sale' : ''}>
        <time>{kstStamp(item.at)}</time><span>{describe(item)}</span>
      </li>)}</ol>
    </div>)}
  </details>;
}

export default function VisitorsReport({data,days,filters}:Props) {
  const people = data?.people ?? [];
  const ready = !!data?.paidReady;
  const channels = breakdown(people,p=>p.channel);
  const source = channels.some(c => c.label === filters.source) ? filters.source as Channel : undefined;
  const subset = source ? people.filter(p=>p.channel===source) : people;
  const state = ready && Object.prototype.hasOwnProperty.call(states, filters.state ?? '') ? filters.state as keyof typeof states : 'all';
  const selected = state === 'all' ? subset : subset.filter(p=>stage(p)===state);
  const total = summarize(subset);
  const landings = breakdown(subset,p=>screenName(p.first));
  const size = 25;
  const pages = Math.max(1,Math.ceil(selected.length/size));
  const page = Math.max(1, Math.min(pages,parseInt(filters.page || '1',10) || 1));
  const href = (from=source || '',view:string=state,num=1) =>
    '?days='+days+(from?'&source='+from:'')+(view==='all'?'':'&state='+view)+(num>1?'&page='+num:'');
  function table(rows:ReturnType<typeof breakdown>, byChannel=false) {
    return <div className="vr-scroll"><table>
      <thead><tr><th>{byChannel?'첫 유입처':'첫 화면'}</th><th>방문자</th><th>주문자</th><th>결제자</th><th>전환율</th><th>결제액</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.label} className={byChannel && r.label===source?'vr-selected':''}>
        <td>{byChannel ? <a href={href(r.label,'all')}>{CHANNEL[r.label as Channel]}</a> : r.label}</td>
        <td data-label="방문자">{n(r.visitors)}</td><td data-label="주문자">{n(r.ordered)}</td><td data-label="결제자">{ready?n(r.buyers):'—'}</td>
        <td data-label="전환율">{ready?rate(r.buyers,r.visitors):'—'}</td><td data-label="결제액">{ready?n(r.amount)+'원':'—'}</td>
      </tr>)}</tbody>
    </table>{!rows.length && <div className="empty">이 기간에 기록된 방문이 없습니다.</div>}</div>;
  }
  return <div className="visitors">
    <div className="atop">
      <div><h1>방문자와 결제 경로</h1><div className="sub">한국시간 기준 · 기간 내 첫 유입처에 결제를 집계합니다</div></div>
      <nav aria-label="집계 기간">{[1,7,28].map(d=><a key={d} href={'?days='+d} aria-current={days===d?'page':undefined}>{d===1?'오늘':'최근 '+d+'일'}</a>)}</nav>
    </div>
    {!data ? <div className="abody"><div className="acard empty">방문 기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</div></div> :
    <div className="abody">
      {!ready && <p role="alert">결제 내역을 확인하지 못해 결제 수치와 상태를 표시하지 않습니다.</p>}
      {source && <p className="vr-filter"><b>{CHANNEL[source]}에서 처음 들어온 방문자</b> <a href={href('','all')}>전체 유입처 보기</a></p>}
      <div className="kpis">
        {[
          ['순방문자',n(total.visitors)+'명','방문 '+n(total.sessions)+'회'],
          ['주문 생성',n(total.ordered)+'명','주문을 한 번 이상 만든 방문자'],
          ['결제 완료',ready?n(total.buyers)+'명':'—',ready?n(total.purchases)+'건 · '+n(total.amount)+'원':'원장 확인 불가'],
          ['결제 전환율',ready?rate(total.buyers,total.visitors):'—','결제자 ÷ 순방문자'],
        ].map(([title,value,detail])=><div className="kpi" key={title}><div className="k">{title}</div><div className="v">{value}</div><div className="dl mut">{detail}</div></div>)}
      </div>
      <p className="vr-filter"><a href={'/admin/blog?days='+days}>블로그 글별 유입·클릭·이탈·결제 보기 →</a></p>
      <p className="vr-note">같은 브라우저는 기간 중 한 명으로 셉니다. 기기 변경·저장소 삭제 시 별도로 잡힐 수 있습니다. 30분 이상 활동이 없거나 다른 유입처로 다시 들어오면 새 방문입니다.
        {ready && <> 환불·0원·점검 결제는 제외합니다. 전체 결제 중 경로 미연결 {n(data.unlinked)}건은 전환율에 포함하지 않습니다.</>}
      </p>
      <section className="acard"><div className="h"><h2>어디에서 왔나요?</h2><span>유입처를 누르면 아래 결과도 함께 바뀝니다</span></div>{table(channels,true)}</section>
      <section className="acard"><div className="h"><h2>어떤 화면으로 들어왔나요?</h2><span>{source ? CHANNEL[source] : '전체 유입처'}</span></div>{table(landings)}</section>
      <section className="acard" id="paths">
        <div className="h"><h2>방문자별 이동 순서</h2><span>최근 활동순 · 행을 누르면 재방문과 결제 시각까지 볼 수 있습니다</span></div>
        {ready && <nav aria-label="결제 상태">{Object.entries(states).map(([k,l])=><a key={k} href={href(source,k)+'#paths'} aria-current={k===state?'page':undefined}>{l}</a>)}</nav>}
        {selected.slice((page-1)*size,page*size).map((person,i)=><Route key={i} person={person} paidReady={ready} />)}
        {!selected.length && <div className="empty">이 조건에 해당하는 방문 기록이 없습니다.</div>}
        {pages>1 && <nav aria-label="방문자 목록">{page>1 && <a href={href(source,state,page-1)+'#paths'}>이전</a>}{page} / {pages}{page<pages && <a href={href(source,state,page+1)+'#paths'}>다음</a>}</nav>}
      </section>
      <p className="vr-note">이전 조회수에서는 개인별 순서를 복원할 수 없습니다. 추적 차단·저장소 차단·관리자 기기는 제외되며 유입처 정보가 없으면 직접 방문으로 표시됩니다. ‘승인 기록 없음’에는 승인 확인 중이거나 환불된 주문도 포함될 수 있습니다. <a href="/admin/funnel">상품별 구매 단계 보기 →</a></p>
    </div>}
  </div>;
}
