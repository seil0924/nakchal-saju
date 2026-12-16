import {stageNames} from '@/lib/owner-stage';
import { getFunnelStats } from '@/lib/admin-funnel';
import { kstStamp } from '@/lib/admin-format';
export const dynamic = 'force-dynamic';
import Link from 'next/link';
import Review, { SOURCE, percent } from './Review';
const STAGES = [
  ['entry_result','유입 결과'], ['bridge_click','이어 보기'], ['input_view','정보 확인'], ['free_result','무료 결과'],
  ['preview_view','미리보기 노출'], ['checkout_open','구매 확인창'], ['payment_start','결제 시도'], ['paid','결제 완료'], ['paid_open','유료 풀이 열림'],
] as const;
const LABEL: Record<string,string> = Object.fromEntries(STAGES);
export default async function FunnelPage({searchParams}:{searchParams:{days?:string}}) {
  const days=searchParams.days==='28'?28:7;
  const s = await getFunnelStats(days);
  return <><div className="atop"><div><h1>구매 전환 흐름</h1><div className="sub">최근 {days}일 · 같은 풀이 여정의 같은 단계는 한 번만 집계</div></div>
    <nav className="funnel-period" aria-label="전환 집계 기간">{([7,28] as const).map(n=>
      <Link key={n} href={'/admin/funnel?days='+n} prefetch={false} aria-current={n===days?'page':undefined}>최근 {n}일</Link>
    )}</nav></div>
    <div className="abody">
      <div className="acard" style={{padding:20,lineHeight:1.8}}>
        <p>닮은 CEO·대표 유형에서 시작한 흐름과 직접 들어온 흐름을 나눠 봅니다. 대표 사주와 투찰 택일을 집계합니다.</p>
        <p>숫자는 사람 수가 아닌 <b>풀이 여정 수</b>입니다. ‘미리보기 노출’은 카드가 화면에 보인 경우이며, 읽었다는 뜻은 아닙니다. 결제 완료는 서버의 실제 결제 기록으로 확인합니다.</p>
        <p>관리자 기기와 알려진 봇은 제외합니다. 이벤트에는 이름·생년월일·연락처·리포트 접근 토큰을 넣지 않습니다.</p>
        <p>{s.first ? `현재 조회 기간의 첫 기록: ${kstStamp(s.first)}` : s.ready?'아직 관측된 여정이 없습니다.':''}</p>
        {!s.ready && <p role="alert">전환 기록을 읽지 못했습니다. 데이터 연결 상태를 확인해주세요.</p>}
        {!s.paidReady && s.ready && <p role="alert">결제 원장을 읽지 못해 완료 수를 표시하지 않습니다. 0건을 뜻하지 않습니다.</p>}
      </div>
      {s.ready && <section className="acard" style={{overflowX:'auto',padding:16}}>
        <h2>대표 사주 · 사업 상황별 결제 전환율</h2>
        <p>최근 {days}일 무료 결과를 본 여정 중 같은 기간에 결제가 확인된 비율입니다. 같은 여정의 반복 조회와 결제는 한 번만 셉니다.</p>
        <table><thead><tr><th>사업 상황</th><th>무료 결과</th><th>주문 확인</th><th>결제 시도</th><th>결제 완료</th><th>전환율</th></tr></thead>
          <tbody>{s.cohorts.map(c=><tr key={c.stage??'legacy'}>
            <th scope="row">{c.stage?stageNames[c.stage]:'선택 기록 없음'}</th>
            <td>{c.free}</td><td>{c.checkout}</td><td>{c.attempt}</td>
            <td>{s.paidReady?c.paid:'확인 불가'}</td><td><b>{percent(s.paidReady?c.paid:null,c.free)}</b></td>
          </tr>)}</tbody>
        </table>
        <p>선택 기능 도입 전 기록과 상황이 없는 여정은 별도로 표시합니다. 모수가 적으면 한 건으로도 비율이 크게 달라집니다.</p>
      </section>}
      {s.ready && <Review rows={s.rows} paidReady={s.paidReady} />}
      {s.ready && <p>같은 기간에 같은 여정으로 기록된 단계만 연결합니다. 전체 매출과 결제 건수는 결제 관리에서 확인하세요.</p>}
      {s.ready && s.rows.map(row => <details className="funnel-details" key={row.source+row.cat}>
        <summary>{SOURCE[row.source]} · {row.cat==='daepyo'?'대표 사주':'투찰 택일'} · 무료 {row.freeToPaid.total}건 · 결제 비율 {percent(s.paidReady?row.freeToPaid.advanced:null,row.freeToPaid.total)}</summary>
        <div className="acard" style={{overflowX:'auto'}}><table><thead><tr>{STAGES.map(([id,label])=><th key={id}>{label}</th>)}</tr></thead>
          <tbody><tr>{STAGES.map(([id])=><td key={id}>{id==='paid'&&!s.paidReady?'확인 불가':row.counts[id]}</td>)}</tr></tbody></table></div>
        <div className="acard"><table><thead><tr><th>단계</th><th>다음 단계 관측</th><th>전환율</th><th>다음 단계 미관측</th></tr></thead><tbody>
          {row.transitions.map(t=><tr key={t.from}><td>{LABEL[t.from]} → {LABEL[t.to]}</td><td>{!s.paidReady&&(t.to==='paid'||t.from==='paid')?'확인 불가':`${t.advanced} / ${t.total}`}</td><td>{!s.paidReady&&(t.to==='paid'||t.from==='paid')?'—':t.total?`${(100*t.advanced/t.total).toFixed(1)}%`:'—'}</td><td>{!s.paidReady&&(t.to==='paid'||t.from==='paid')?'—':t.missing}</td></tr>)}
        </tbody></table></div>
        <p style={{padding:'4px 16px',fontSize: 'var(--krds-pc-font-size-body-xsmall)'}}>구매 확인창 닫기 {row.counts.checkout_close} · 결제 취소 {row.counts.payment_cancel} · 확인 중 {row.counts.payment_pending} · 오류 {row.counts.payment_error}</p>
      </details>)}
      <p style={{padding:16,lineHeight:1.8}}>‘다음 단계 미관측’에는 아직 진행 중인 경우, 다음 날 돌아오는 경우, 기록 전송이 막힌 경우도 포함됩니다. 이탈을 확정하지 않습니다. 취소·확인 중·오류는 발생 이력으로, 이후 결제가 완료된 여정에도 남습니다. 단계를 건너뛰면 뒤 단계의 관측 수가 앞 단계보다 많을 수 있습니다.</p>
    </div></>;
}
