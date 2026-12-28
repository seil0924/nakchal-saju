export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { getViewStats } from '@/lib/admin-views';
import { getAllColumns } from '@/lib/column';
import { pageOf, srcName, srcLine } from './page-name';

const MAIN_SRC = ['naver', 'google', 'direct'];
const R: React.CSSProperties = { textAlign: 'right' };

export default async function AdminViews() {
  const s = await getViewStats();
  // 슬러그만으로는 어떤 글인지 모르니 제목을 붙여준다.
  const titleOf = new Map(getAllColumns().map(c => [c.slug, c.title]));

  return (
    <>
      <div className="atop">
        <div>
          <h1>조회수</h1>
          <a href="/admin/visitors" style={{textDecoration:'underline'}}>순방문자와 결제까지의 이동 경로 보기 →</a>
          <div className="sub">익명 집계 · 같은 브라우저에서 화면별로 하루 1회 집계합니다 (한국시간) · 관리자 화면을 연 기기는 세지 않습니다</div>
        </div>
      </div>

      {/* 이 경고를 지우지 말 것. 지우면 옛 숫자를 다시 진짜로 착각하게 된다. */}
      <div className="abody">
        <details className="acard" style={{ background: 'var(--krds-color-light-gray-5)', borderColor: 'var(--krds-color-light-secondary-20)' }}>
          <summary style={{ padding: '11px 15px', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-gray-70)', cursor: 'pointer' }}>옛 숫자 주의: 2026-10-23 이전에는 운영자 방문, 2026-08-27 이전에는 검색엔진 크롤러가 섞여 있습니다</summary>
          <div style={{ padding: '0 15px 13px', fontSize: 12.5, lineHeight: 1.75, color: 'var(--krds-color-light-gray-70)' }}>
            <b>2026-10-23 이전 ‘무료 입력 화면’ 숫자에는 리포트 결과 화면이 섞여 있습니다.</b> 그날부터 둘을 따로 셉니다.
            같은 날부터 관리자 화면을 연 기기(운영자·점검)는 세지 않습니다. 그 전 숫자에는 운영자 점검 방문이 들어 있습니다.<br />
            <b>2026-08-27 이전 수치에는 검색엔진 크롤러가 섞여 있습니다.</b><br />
            칼럼 133회·닮은 CEO 116회가 찍혔는데 사이트맵의 그 계열 URL 수가 각각 124개·101개였습니다 —
            사람이 아니라 크롤러가 사이트맵을 한 번 훑은 자국입니다. 서치콘솔 클릭 수와도 맞지 않았습니다.
            그날부터 봇을 걸러 저장하지 않습니다. <b>추세는 그 이후 숫자로만 보세요.</b>
          </div>
        </details>
        {!s.ready && (
          <div className="acard">
            <div className="empty">
              조회 기록을 불러오지 못했습니다. 새로고침 후에도 계속되면 DB 연결과 조회 권한을 확인해 주세요.
            </div>
          </div>
        )}

        {s.ready && (
          <>
            <div className="atop" style={{ marginTop: 8 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>최근 7일, 날짜별로 어디서 왔나</h1><div className="sub">한 기기가 한 화면을 하루 1회 · 한국시간</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>날짜</th><th style={R}>합계</th>{MAIN_SRC.map(x => <th key={x} style={R}>{srcName(x)}</th>)}<th style={R}>그 밖</th></tr>
                {s.days.map((d, i) => {
                  const rest = d.total - MAIN_SRC.reduce((a, x) => a + (d.bySrc[x] ?? 0), 0);
                  return (
                    <tr key={d.ymd}>
                      <td><b>{d.ymd.slice(5).replace('-', '.')}</b>{i === 0 && <span style={{ color: 'var(--krds-color-light-gray-60)' }}> 오늘</span>}</td>
                      <td style={{ ...R, fontWeight: 'var(--krds-font-weight-bold)' }}>{d.total}</td>
                      {MAIN_SRC.map(x => <td key={x} style={R}>{d.bySrc[x] ?? 0}</td>)}
                      <td style={R} title={srcLine(Object.fromEntries(Object.entries(d.bySrc).filter(([k]) => !MAIN_SRC.includes(k))))}>{rest}</td>
                    </tr>
                  );
                })}
              </tbody></table>
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>방금 들어온 방문</h1><div className="sub">최근 50건 · 언제, 어느 화면을, 어디서 · 누가 봤는지는 남기지 않습니다</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>시각</th><th>화면</th><th>어디서</th></tr>
                {s.recent.map((r, i) => {
                  const p = pageOf(r.kind, r.slug);
                  return (
                    <tr key={i}>
                      <td style={{ color: 'var(--krds-color-light-gray-60)', whiteSpace: 'nowrap' }}>{r.at}</td>
                      <td>{p.href ? <Link href={p.href} target="_blank" style={{ color: 'inherit' }}>{p.name}</Link> : p.name}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{srcName(r.src)}</td>
                    </tr>
                  );
                })}
                {s.recent.length === 0 && <tr><td colSpan={3}><div className="empty">아직 기록이 없습니다.</div></td></tr>}
              </tbody></table>
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>최근 7일 많이 본 화면</h1><div className="sub">상위 20 · 어디서 왔는지 같이</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>화면</th><th style={R}>조회</th><th>어디서</th></tr>
                {s.pages7.map((p, i) => {
                  const n = pageOf(p.kind, p.slug);
                  return (
                    <tr key={i}>
                      <td>{n.href ? <Link href={n.href} target="_blank" style={{ color: 'inherit' }}>{n.name}</Link> : n.name}</td>
                      <td style={{ ...R, fontWeight: 'var(--krds-font-weight-bold)' }}>{p.count}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--krds-color-light-gray-70)' }}>{srcLine(p.bySrc)}</td>
                    </tr>
                  );
                })}
                {s.pages7.length === 0 && <tr><td colSpan={3}><div className="empty">최근 7일 기록이 없습니다.</div></td></tr>}
              </tbody></table>
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>화면 종류별</h1><div className="sub">오늘 · 최근 7일 · 누적</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>화면</th><th style={{ textAlign: 'right' }}>오늘</th><th style={{ textAlign: 'right' }}>최근 7일</th><th style={{ textAlign: 'right' }}>누적</th></tr>
                {s.kinds.map(k => (
                  <tr key={k.kind}>
                    <td><b>{k.label}</b></td>
                    <td style={{ textAlign: 'right' }}>{k.today.toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>{k.d7.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', fontWeight: 'var(--krds-font-weight-bold)' }}>{k.total.toLocaleString()}</td>
                  </tr>
                ))}
                {s.kinds.length === 0 && <tr><td colSpan={4}><div className="empty">아직 기록이 없습니다. 방문이 쌓이면 표시됩니다.</div></td></tr>}
              </tbody></table>
            </div>


            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>유입원</h1><div className="sub">어디서 들어왔는가 · 방문 첫 화면 기준</div></div></div>
            <div className="acard">
              {!s.srcReady ? (
                <div className="empty">
                  유입원 계측이 아직 켜지지 않았습니다.<br />
                  Supabase → SQL Editor 에서 <b>supabase/page_views_src.sql</b> 을 한 번 실행하면 이 표가 채워집니다.
                </div>
              ) : (
                <table><tbody>
                  <tr><th>유입원</th><th style={{ textAlign: 'right' }}>오늘</th><th style={{ textAlign: 'right' }}>최근 7일</th><th style={{ textAlign: 'right' }}>누적</th></tr>
                  {s.srcs.map(v => (
                    <tr key={v.src}>
                      <td><b>{v.label}</b></td>
                      <td style={{ textAlign: 'right' }}>{v.today.toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>{v.d7.toLocaleString()}</td>
                      <td style={{ textAlign: 'right', fontWeight: 'var(--krds-font-weight-bold)' }}>{v.total.toLocaleString()}</td>
                    </tr>
                  ))}
                  {s.srcs.length === 0 && <tr><td colSpan={4}><div className="empty">아직 기록이 없습니다.</div></td></tr>}
                </tbody></table>
              )}
            </div>
            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>상품 상세페이지별 조회수</h1><div className="sub">여기서 무료 입력으로 넘어간다</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>상품</th><th style={{ textAlign: 'right' }}>조회</th></tr>
                {s.products.map(p => (
                  <tr key={p.slug}>
                    <td><Link href={`/product/${p.slug}`} style={{ color: 'inherit' }}>{p.slug}</Link></td>
                    <td style={{ textAlign: 'right', fontWeight: 'var(--krds-font-weight-bold)' }}>{p.count.toLocaleString()}</td>
                  </tr>
                ))}
                {s.products.length === 0 && <tr><td colSpan={2}><div className="empty">아직 상세페이지 조회 기록이 없습니다.</div></td></tr>}
              </tbody></table>
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>화면별 조회수</h1><div className="sub">기록이 있는 모든 화면 · 최근 7일 조회순</div></div></div>
            <div className="acard" style={{ maxHeight: 520, overflow: 'auto' }}>
              <table><tbody>
                <tr><th>화면</th><th style={R}>오늘</th><th style={R}>7일</th><th style={R}>누적</th></tr>
                {s.pages.map(p => {
                  const n = pageOf(p.kind, p.slug);
                  return (
                    <tr key={p.kind + '|' + p.slug}>
                      <td>{n.href ? <Link href={n.href} prefetch={false} style={{ color: 'inherit' }}>{n.name}</Link> : n.name}</td>
                      <td style={R}>{p.today.toLocaleString()}</td>
                      <td style={R}>{p.count.toLocaleString()}</td>
                      <td style={R}>{p.total.toLocaleString()}</td>
                    </tr>
                  );
                })}
                {s.pages.length === 0 && <tr><td colSpan={4}><div className="empty">아직 기록이 없습니다.</div></td></tr>}
              </tbody></table>
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>칼럼별 조회수</h1><div className="sub">상위 20편</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>칼럼</th><th style={{ textAlign: 'right' }}>조회</th></tr>
                {s.columns.map(c => (
                  <tr key={c.slug}>
                    <td>
                      <Link href={`/column/${c.slug}`} style={{ color: 'inherit' }}>{titleOf.get(c.slug) ?? c.slug}</Link>
                      <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', fontFamily: 'monospace' }}>{c.slug}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 'var(--krds-font-weight-bold)' }}>{c.count.toLocaleString()}</td>
                  </tr>
                ))}
                {s.columns.length === 0 && <tr><td colSpan={2}><div className="empty">아직 칼럼 조회 기록이 없습니다.</div></td></tr>}
              </tbody></table>
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>닮은 CEO · 발주처</h1><div className="sub">상세 페이지별 조회</div></div></div>
            <div className="acard">
              <table><tbody>
                <tr><th>구분</th><th>대상</th><th style={{ textAlign: 'right' }}>조회</th></tr>
                {s.ceo.map(c => (
                  <tr key={'ceo-' + c.slug}><td>닮은 CEO</td><td>{c.slug === 'invite' ? '초대장' : decodeURIComponent(c.slug)}</td><td style={{ textAlign: 'right', fontWeight: 'var(--krds-font-weight-bold)' }}>{c.count.toLocaleString()}</td></tr>
                ))}
                {s.balju.map(c => (
                  <tr key={'bal-' + c.slug}><td>발주처</td><td>{decodeURIComponent(c.slug)}</td><td style={{ textAlign: 'right', fontWeight: 'var(--krds-font-weight-bold)' }}>{c.count.toLocaleString()}</td></tr>
                ))}
                {s.ceo.length === 0 && s.balju.length === 0 && <tr><td colSpan={3}><div className="empty">아직 기록이 없습니다.</div></td></tr>}
              </tbody></table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
