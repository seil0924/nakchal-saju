// /admin/reviews — 후기 승인.
// 접수는 전부 숨김으로 들어온다. 여기서 올려야 /review 에 보인다.
// 광고로 보이는 글은 표시만 해 두고 판단은 사람이 한다 — 자동 반려는 멀쩡한 후기를 먹는다.
export const dynamic = 'force-dynamic';
import { revalidatePath } from 'next/cache';
import { listAllReviews, setApproved, insertAdminReview, deleteReview, SOURCES, reviewProof } from '@/lib/reviews-db';
import { reviewBadge, looksPromotional, stars, validateReview, BIZ, NICK_MAX, BODY_MAX } from '@/lib/reviews';
import { authEnabled, isAdmin } from '@/lib/supabase/server';

const touch = () => { revalidatePath('/admin/reviews'); revalidatePath('/review'); revalidatePath('/'); revalidatePath('/pricing'); revalidatePath('/product/[slug]', 'page'); };

function Source({source}:{source?:string|null}) {
  const proof=reviewProof(source);
  const label=source && !proof.verifiedBuyer ? source+'로 받음' : reviewBadge(proof);
  return <span>{label}{proof.answersConsent ? ' · 상품 소개·구매 안내에 선택 답변 공개 동의' : proof.caseConsent ? ' · 구매 안내에 두 답변 공개 동의' : proof.product && ' · 상품명 공개'}</span>;
}

// 서버 액션은 레이아웃의 관리자 확인을 거치지 않는다 — 액션 주소만 알면 누구나 POST 할 수 있다.
// 여기가 비어 있어서, 관리자가 아니어도 후기를 올리고(홈·/review 에 공개된다) 지우고 지어 넣을 수 있었다.
async function guard() { return authEnabled() && (await isAdmin()); }

async function approve(formData: FormData) {
  'use server';
  if (!(await guard())) return;
  const id = Number(formData.get('id'));
  const to = String(formData.get('to')) === '1';
  if (Number.isInteger(id)) { await setApproved(id, to); touch(); }
}

async function remove(formData: FormData) {
  'use server';
  if (!(await guard())) return;
  const id = Number(formData.get('id'));
  if (Number.isInteger(id)) { await deleteReview(id); touch(); }
}

// 전화·카톡으로 받은 후기를 옮겨 적는 자리. 공개 폼과 같은 검증을 태운다.
async function addReview(formData: FormData) {
  'use server';
  if (!(await guard())) return;
  const v = validateReview({
    nickname: formData.get('nickname'), biz: formData.get('biz'),
    rating: formData.get('rating'), body: formData.get('body'),
  });
  if (!v.ok || !v.value) return;
  await insertAdminReview(v.value, String(formData.get('source') || '기타'), String(formData.get('received') || ''));
  touch();
}

const inp: React.CSSProperties = {
  width: '100%', padding: '10px 12px', fontSize: 'var(--krds-pc-font-size-body-small)', fontFamily: 'inherit',
  border: '1px solid var(--krds-color-light-gray-10)', borderRadius: 9, background: '#fff', color: 'var(--krds-color-light-gray-90)',
};
const lbl: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-gray-70)', display: 'block', marginBottom: 5 };

export default async function AdminReviews() {
  const { ready, rows, why } = await listAllReviews();
  const pending = rows.filter(r => !r.approved);
  const live = rows.filter(r => r.approved);

  return (
    <>
      <div className="atop">
        <div>
          <h1>후기</h1>
          <div className="sub">승인하면 이용 후기와 동의한 상품 화면에 공개됩니다. 개인정보나 낙찰·매출 증가를 서비스 효과로 단정하는 글은 게시하지 마세요.</div>
        </div>
      </div>

      <div className="abody">
        {!ready && (
          <div className="acard"><div className="empty">
            후기를 읽지 못했습니다.<br />
            Supabase → SQL Editor 에서 <b>supabase/reviews.sql</b> 을 한 번 실행하면 이 화면이 채워집니다.
            {why && <div style={{ marginTop: 10, fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-primary-70)', background: 'var(--krds-color-light-danger-5)', border: '1px solid var(--krds-color-light-danger-10)', borderRadius: 8, padding: '9px 11px', textAlign: 'left', wordBreak: 'break-word' }}>
              <b>실제 사유</b> — {why}
            </div>}
          </div></div>
        )}

        {ready && why && (
          <div className="acard"><div style={{ fontSize: 12.5, color: 'var(--krds-color-light-primary-70)', background: 'var(--krds-color-light-danger-5)', border: '1px solid var(--krds-color-light-danger-10)', borderRadius: 9, padding: '10px 12px', lineHeight: 1.7 }}>
            {why}
          </div></div>
        )}
        {ready && (
          <>
            {/* 직접 입력 — 전화·카톡으로 받은 후기를 옮겨 적는 자리 */}
            <div className="acard" style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 'var(--krds-pc-font-size-body-small)', fontWeight: 'var(--krds-font-weight-bold)', margin: '0 0 4px' }}>후기 직접 입력</h2>
              <p style={{ fontSize: 12.5, color: 'var(--krds-color-light-gray-60)', lineHeight: 1.7, margin: '0 0 14px' }}>
                전화·카톡으로 받은 후기를 옮겨 적는 자리입니다. 입력하면 <b>바로 게시</b>됩니다.
              </p>
              <form action={addReview} style={{ display: 'grid', gap: 11 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11 }}>
                  <div><label style={lbl} htmlFor="a-nick">표시할 이름</label>
                    <input style={inp} id="a-nick" name="nickname" required maxLength={NICK_MAX} placeholder="대전 K대표" /></div>
                  <div><label style={lbl} htmlFor="a-biz">업종</label>
                    <select style={inp} id="a-biz" name="biz" defaultValue="">
                      <option value="">고르지 않음</option>
                      {BIZ.map(b => <option key={b} value={b}>{b}</option>)}
                    </select></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 11 }}>
                  <div><label style={lbl} htmlFor="a-rating">별점</label>
                    <select style={inp} id="a-rating" name="rating" defaultValue="5">
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}점</option>)}
                    </select></div>
                  <div><label style={lbl} htmlFor="a-src">받은 경로</label>
                    <select style={inp} id="a-src" name="source" defaultValue="전화">
                      {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select></div>
                  <div><label style={lbl} htmlFor="a-rcv">받은 날짜</label>
                    <input style={inp} id="a-rcv" name="received" type="date" /></div>
                </div>
                <div><label style={lbl} htmlFor="a-body">후기 내용</label>
                  <textarea style={{ ...inp, minHeight: 96, lineHeight: 1.7, resize: 'vertical' }}
                    id="a-body" name="body" required maxLength={BODY_MAX}
                    placeholder="받은 말씀을 그대로 옮겨 적어 주십시오." /></div>
                <button type="submit" style={{ justifySelf: 'start', padding: '10px 20px', borderRadius: 10, border: 0, background: 'var(--navy)', color: '#fff', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 13.5, cursor: 'pointer' }}>
                  등록하고 바로 게시
                </button>
              </form>
              <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, margin: '12px 0 0' }}>
                받은 경로와 날짜는 관리자 화면에만 남고 손님에게는 안 보입니다.
              </p>
            </div>

            <div className="atop" style={{ marginTop: 4 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>승인 대기 {pending.length}건</h1></div></div>
            {!!pending.length && <p>공개 전 별명과 본문에 실명, 생년월일, 전화번호, 주소 등 개인정보가 없는지 확인해 주세요.</p>}
            <div className="acard">
              {pending.length === 0 && <div className="empty">대기 중인 후기가 없습니다.</div>}
              {pending.map(r => (
                <div key={r.id} style={{ borderTop: '1px solid var(--krds-color-light-gray-10)', padding: '12px 0' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <b>{r.nickname}</b>
                    <Source source={r.source}/>
                    {reviewProof(r.source).caseConsent && <b>승인 전에 해당 상품의 장과 무료 풀이와의 차이가 구체적으로 적혀 있고 개인정보가 없는지 확인해 주세요.</b>}
                    {r.biz && <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>{r.biz}</span>}
                    <span style={{ color: 'var(--krds-color-light-secondary-60)', fontSize: 'var(--krds-pc-font-size-body-xsmall)' }}>{stars(r.rating)}</span>
                    <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>{(r.created_at || '').slice(0, 16).replace('T', ' ')}</span>
                    {looksPromotional(r.body) && (
                      <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-primary-70)', background: 'var(--krds-color-light-danger-5)', border: '1px solid var(--krds-color-light-danger-10)', borderRadius: 'var(--krds-radius-max)', padding: '2px 8px' }}>
                        광고 의심 — 링크·연락처
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.75, color: 'var(--krds-color-light-gray-80)', margin: '6px 0 9px', whiteSpace: 'pre-wrap' }}>{r.body}</p>
                  <form action={approve}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="to" value="1" />
                    <button type="submit" style={{ padding: '7px 14px', borderRadius: 9, border: 0, background: 'var(--navy)', color: '#fff', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 12.5, cursor: 'pointer' }}>올리기</button>
                  </form>
                </div>
              ))}
            </div>

            <div className="atop" style={{ marginTop: 22 }}><div><h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)' }}>게시 중 {live.length}건</h1></div></div>
            <div className="acard">
              {live.length === 0 && <div className="empty">게시된 후기가 없습니다.</div>}
              {live.map(r => (
                <div key={r.id} style={{ borderTop: '1px solid var(--krds-color-light-gray-10)', padding: '12px 0' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <b>{r.nickname}</b>
                    {r.biz && <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>{r.biz}</span>}
                    <span style={{ color: 'var(--krds-color-light-secondary-60)', fontSize: 'var(--krds-pc-font-size-body-xsmall)' }}>{stars(r.rating)}</span>
                    <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>{(r.created_at || '').slice(0, 16).replace('T', ' ')}</span>
                    <Source source={r.source}/>
                  </div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.75, color: 'var(--krds-color-light-gray-80)', margin: '6px 0 9px', whiteSpace: 'pre-wrap' }}>{r.body}</p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <form action={approve}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="to" value="0" />
                      <button type="submit" style={{ padding: '7px 14px', borderRadius: 9, border: '1px solid var(--krds-color-light-gray-10)', background: '#fff', color: 'var(--krds-color-light-gray-70)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 12.5, cursor: 'pointer' }}>내리기</button>
                    </form>
                    <form action={remove}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" style={{ padding: '7px 14px', borderRadius: 9, border: '1px solid var(--krds-color-light-danger-10)', background: '#fff', color: 'var(--krds-color-light-primary-70)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 12.5, cursor: 'pointer' }}>삭제</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
