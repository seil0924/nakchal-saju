export const dynamic = 'force-dynamic';
import { getStats, listPayments, listMembers, won } from '@/lib/admin-data';
import { getViewStats } from '@/lib/admin-views';
import { getVisitors } from '@/lib/admin-visitors';
import { srcLine } from './views/page-name';

export default async function AdminDash() {
  const [s, v, visits] = await Promise.all([getStats(), getViewStats(), getVisitors(1)]);
  const today = v.days[0];
  // 운영자가 해 본 결제·가입은 뺀다(lib/admin-test). 전체는 각 목록의 '점검·운영' 칸에서 본다.
  const pays = (await listPayments()).filter(p => !p.test).slice(0, 5);
  const mems = (await listMembers()).filter(m => !m.test).slice(0, 5);
  return (
    <>
      <div className="atop"><div><h1>대시보드</h1><div className="sub">오늘의 운영 현황 · 한국시간 기준</div></div></div>
      <div className="abody">
        <div className="kpis">
          <div className="kpi">
            <div className="k">오늘 순방문자</div>
            <div className="v">{visits ? <>{visits.people.length.toLocaleString('ko-KR')}<small> 명</small></> : '—'}</div>
            <div className="dl mut"><a href="/admin/visitors?days=1">브라우저 기준 · 유입과 결제 경로 보기 →</a></div>
          </div>
          <div className="kpi">
            <div className="k"><span className="dot" style={{ background: '#2f4a7a' }} />오늘 조회</div>
            <div className="v">{today ? <>{today.total.toLocaleString('ko-KR')}<small> 회</small></> : '—'}</div>
            <div className="dl mut">
              <a href="/admin/views">{!today ? '조회 기록을 불러오지 못했습니다' : today.total ? srcLine(today.bySrc)
                : '최근 7일 ' + v.days.reduce((sum, d) => sum + d.total, 0).toLocaleString('ko-KR') + '회'}</a>
              {' · 브라우저·화면당 하루 1회'}
            </div>
          </div>
          <div className="kpi"><div className="k"><span className="dot" style={{ background: '#2f6b57' }} />오늘 결제창 열림</div><div className="v">{s.todayTries.toLocaleString('ko-KR')}<small> 번</small></div><div className="dl mut">그중 완료 {s.todayPay}건 · 나머지는 닫거나 실패</div></div>
          <div className="kpi"><div className="k"><span className="dot" style={{ background: 'var(--gold)' }} />결제 완료</div><div className="v">{s.paid.toLocaleString('ko-KR')}<small> 건</small></div><div className="dl mut">누적 · 환불 {s.refunded}건{s.testPaid ? `, 점검 ${s.testPaid}건`: ''}은 뺌</div></div>
          <div className="kpi"><div className="k"><span className="dot" style={{ background: 'var(--red)' }} />이번 달 매출</div><div className="v">{won(s.mrr)}<small> 원</small></div><div className="dl mut">이번 달 1일부터 완료 결제 합계{s.testPaid ? ' · 점검 결제 뺌' : ''}</div></div>
          <div className="kpi"><div className="k"><span className="dot" style={{ background: '#7a5cae' }} />오늘 발급 리포트</div><div className="v">{s.todayReports.toLocaleString('ko-KR')}<small> 건</small></div><div className="dl mut">{s.testReports ? `점검용 ${s.testReports}건 제외` : '오늘 0시부터'}</div></div>
          <div className="kpi"><div className="k"><span className="dot" style={{ background: 'var(--krds-color-light-secondary-60)' }} />오늘 결제</div><div className="v">{s.todayPay}<small> 건</small></div><div className="dl mut">{won(s.todayPayAmt)}원</div></div>
        </div>
        <div className="cols">
          <div className="acard">
            <div className="h"><div className="t">최근 결제 시도</div><a href="/admin/payments">전체 보기 →</a></div>
            <table><tbody>
              <tr><th>주문</th><th>구매자</th><th>상품</th><th>금액</th><th>상태</th><th>일시</th></tr>
              {pays.map((p, i) => (
                <tr key={i}><td>#{p.id}</td><td className="who">{p.name}<em>{p.email}</em></td><td>{p.item}</td><td className="amt">{won(p.amount)}</td><td><span className={'pill ' + (p.status === '완료' ? 'done' : 'refund')}>{p.status}</span></td><td style={{ color: 'var(--krds-color-light-gray-60)' }}>{p.at}</td></tr>
              ))}
              {pays.length === 0 && <tr><td colSpan={6}><div className="empty">결제 내역이 없습니다.</div></td></tr>}
            </tbody></table>
          </div>
          <div className="acard">
            <div className="h"><div className="t">최근 가입</div><a href="/admin/members">전체 보기 →</a></div>
            <table><tbody>
              {mems.map((m, i) => (
                <tr key={i}><td><span className={'ci ' + m.provider}>{m.provider[0].toUpperCase()}</span></td><td className="who">{m.name}<em>{m.email}</em></td><td style={{ textAlign: 'right', color: 'var(--krds-color-light-gray-60)' }}>{m.joined}</td></tr>
              ))}
              {mems.length === 0 && <tr><td colSpan={3}><div className="empty">회원이 없습니다.</div></td></tr>}
            </tbody></table>
          </div>
        </div>
      </div>
    </>
  );
}
