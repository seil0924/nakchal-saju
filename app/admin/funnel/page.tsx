import {productName,PRODUCTS} from '@/lib/funnel';
import {stageNames} from '@/lib/owner-stage';
import { getFunnelStats, readFunnelEvents } from '@/lib/admin-funnel';
import { kstStamp } from '@/lib/admin-format';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { redirect } from 'next/navigation';
import { authEnabled, isAdmin } from '@/lib/supabase/server';
import PurchaseSteps from './PurchaseSteps';
import {getRepeatMetrics} from '@/lib/admin-repeat-metrics';
import { getFirstSteps,getOwnerComparison } from '@/lib/admin-owner-comparison';
import OwnerComparison from './OwnerComparison';
import Review, { SOURCE, percent } from './Review';
const STAGES = [
  ['birth_start','생일 입력 시작'], ['birth_complete','생일 확인 완료'], ['trait_open','상세 기질'], ['offer_jump','가격 안내 클릭'], ['sample_view','예시 노출'], ['sample_open','예시 열람'], ['buyer_start','주문자 입력'], ['card_window','카드창 호출'],
  ['entry_result','유입 결과'], ['bridge_click','이어 보기'], ['input_view','정보 확인'], ['free_result','무료 결과'],
  ['preview_view','유료 안내 노출'], ['checkout_open','구매 확인창'], ['order_submit','주문 제출'], ['payment_start','결제 준비 요청'], ['paid','결제 완료'], ['paid_open','유료 풀이 열림'],
] as const;
const LABEL: Record<string,string> = Object.fromEntries(STAGES);
export default async function FunnelPage({searchParams}:{searchParams:{days?:string;compare?:string;device?:string;channel?:string}}) {
  if (authEnabled() && !(await isAdmin())) redirect('/');
  const period = searchParams.compare==='day'||searchParams.compare==='week'?searchParams.compare:'release';
  const days=searchParams.days==='28'?28:7;
  const now=Date.now();
  const events=readFunnelEvents(days,now);
  const [s,comparison,steps,repeat] = await Promise.all([
    getFunnelStats(days,now,events),getOwnerComparison(period,now),getFirstSteps(days,now),getRepeatMetrics(days,now,events,{channel:searchParams.channel,device:searchParams.device})
  ]);
  const active=s.rows.filter(r=>Object.values(r.counts).some(Boolean));
  const products=PRODUCTS.filter(cat=>cat!=='bokchae' && active.some(r=>r.cat===cat));
  const problems=[
    ['buyer_invalid','성함·번호 입력 오류'],['consent_missing','필수 동의 누락'],['report_error','풀이 생성 오류'],
    ['duplicate','기존 구매 확인'],['prepare_error','주문 준비 실패'],['window_error','카드창 호출 실패'],
    ['approval_error','승인 응답 미확인'],['payment_cancel','취소'],['payment_pending','승인 확인 중'],
    ['payment_error','결제 오류'],['checkout_close','주문창 닫음'],['covered','0원 열람'],
  ];
  return <><div className="atop"><div><h1>구매 전환 흐름</h1><div className="sub">첫 방문 비교와 상품별 집계 · 한국시간</div></div>
    <nav className="funnel-period" aria-label="상품별 전환 집계 기간">{([7,28] as const).map(n=>
      <a key={n} href={'/admin/funnel?days='+n+'&compare='+period} aria-current={n===days?'page':undefined}>상품별 {n}일</a>
    )}</nav></div>
    <div className="abody">
      <PurchaseSteps steps={steps} repeat={repeat} days={days} period={period} device={searchParams.device} channel={searchParams.channel}/>
      <OwnerComparison days={days} result={comparison}/>
      <h2>상품별 전환 · 최근 {days}일</h2>
      <div className="acard" style={{padding:20,lineHeight:1.8}}>
        <p>전체 유료 풀이와 명당·발주처 이용권을 상품별로 봅니다. 복채는 별도 집계합니다. <a href="/admin/payments">결제 원장 확인 →</a></p>
        <p>익명 여정 기준입니다. 유료 안내는 화면에 보인 경우만, 결제 준비 요청은 카드 승인 전 주문을 요청한 경우를 셉니다. 완료는 원장에 연결된 0원 초과 결제 중 점검용으로 확인된 건과 환불을 제외합니다.</p>
        <p>{s.first ? `현재 조회 기간의 첫 기록: ${kstStamp(s.first)}` : s.ready?'아직 관측된 여정이 없습니다.':''}</p>
        {!s.ready && <p role="alert">전환 기록을 읽지 못했습니다. 데이터 연결 상태를 확인해주세요.</p>}
        {!s.paidReady && s.ready && <p role="alert">결제 원장을 읽지 못해 완료 수를 표시하지 않습니다. 0건을 뜻하지 않습니다.</p>}
      </div>
      {s.ready && products.length>0 && <section className="acard" style={{padding:16,overflowX:'auto'}}>
        <h2>화면별 누적 기록 · 최근 {days}일</h2>
        <p>무료 결과를 본 같은 여정에서 주문창과 완료까지 확인된 수입니다. 두 화면의 노출 기간과 유입 구성이 달라질 수 있습니다.</p>
        <table><thead><tr><th>상품</th><th>화면</th><th>무료 결과</th><th>주문창</th><th>완료</th><th>무료 → 완료</th></tr></thead>
          <tbody>{products.flatMap(cat=>(['before','after','personal','connected'] as const).filter(period=>!['personal','connected'].includes(period)||cat==='daepyo').map(period=>{
            const group=active.filter(r=>r.cat===cat && (cat!=='daepyo'||r.source==='home')).map(r=>r[period]);
            const sum=(name:'free'|'checkout'|'paid')=>group.reduce((n,g)=>n+g[name],0);
            const free=sum('free');
            return <tr key={cat+period}><th scope="row">{productName(cat)}</th><td>{period==='before'?'초기':period==='after'?'기존':period==='personal'?'개인화':'비용 습관 연결'}</td>
              <td>{free||'—'}</td><td>{free?sum('checkout'):'—'}</td><td>{free&&s.paidReady?sum('paid'):'—'}</td>
              <td><b>{percent(s.paidReady?sum('paid'):null,free)}</b></td></tr>;
          }))}</tbody>
        </table>
        <p>초기 화면은 대표 사주와 투찰 택일만 기록했습니다. 대표 사주는 홈 경로로 분류된 여정끼리 비교합니다. 개인화와 비용 습관 연결은 각각 변경 전후 홈 화면입니다. 이 표는 노출 기간을 맞추기 전의 누적 기록입니다. ‘—’는 비교 자료가 없습니다. 표본이 적거나 구매까지 시간이 걸리면 전환율이 크게 변합니다.</p>
      </section>}
      {s.ready && active.length>0 && <section className="acard" style={{padding:16,overflowX:'auto'}}>
        <h2>주문·결제 중 확인할 항목</h2>
        <p>결제 요청은 주문 준비 단계입니다. 오류와 취소는 재시도 후 성공한 여정에도 남습니다. 한 여정에서 여러 항목이 잡힐 수 있습니다.</p>
        <table><thead><tr><th>상품</th><th>경로</th><th>주문창</th><th>결제 요청</th><th>완료</th><th>확인 항목</th></tr></thead>
        <tbody>{active.map(r=><tr key={r.source+r.cat}>
          <th scope="row">{productName(r.cat)}</th><td>{SOURCE[r.source]}</td>
          <td>{r.counts.checkout_open}</td><td>{r.counts.payment_start}</td><td>{s.paidReady?r.counts.paid:'—'}</td>
          <td style={{whiteSpace:'normal',minWidth:'13em'}}>{problems.filter(([key])=>r.counts[key]).map(([key,title])=>title+' '+r.counts[key]).join(' · ')||'기록 없음'}</td>
        </tr>)}</tbody></table>
      </section>}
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
      {s.ready && <Review rows={active} paidReady={s.paidReady} />}
      {s.ready && <p>같은 기간에 같은 여정으로 기록된 단계만 연결합니다. 전체 매출과 결제 건수는 결제 관리에서 확인하세요.</p>}
      {s.ready && active.map(row => <details className="funnel-details" key={row.source+row.cat}>
        <summary>{SOURCE[row.source]} · {productName(row.cat)} · 무료 {row.freeToPaid.total}건 · 결제 비율 {percent(s.paidReady?row.freeToPaid.advanced:null,row.freeToPaid.total)}</summary>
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
