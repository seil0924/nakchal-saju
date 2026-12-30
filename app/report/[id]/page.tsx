'use client';
import {gaEvent,gaPurchaseDone} from '@/lib/ga';
import BasicReading, {hasBasicReading,ReadingOpening} from '@/app/_components/BasicReading';
import { receiptPath, readingForYear, readingYearParam } from '@/lib/reading-session';
import { usePaymentReturn } from '@/app/_components/usePaymentReturn';
import PaidBook from '@/app/_components/PaidBook';
import InviteShare from '@/app/_components/InviteShare';
import type {Invitation} from '@/lib/invitation';
import ReportDownload from '@/app/_components/ReportDownload';
import type {OwnerBook} from '@/lib/owner-book';
import { TigerBusy, TigerScene, TigerLoader, ReadingMeter } from '@/app/_components/TigerMotion';
import { usePurchaseNotice } from '@/app/_components/usePurchaseNotice';
import OwnerShortcuts from '@/app/_components/OwnerShortcuts';
import DecisionCalendar from '@/app/_components/DecisionCalendar';
import type { DecisionMonths } from '@/lib/decision-months';
import CashRunway from '@/app/_components/CashRunway';
import QuotePractice from '@/app/_components/QuotePractice';
import type { QuoteExample } from '@/lib/quote-example';
import OwnerRhythm from '@/app/_components/OwnerRhythm';
import type { OwnerCycle } from '@/lib/owner-cycle';
import { ReadingArt } from '@/app/_components/Mascot';
import { readingOrder, RANK } from '@/lib/reading-order';
import ReadingSectionTitle from '@/app/_components/ReadingSectionTitle';
import ChapterHeading from '@/app/_components/ChapterHeading';
import OwnerAnswer, { firstAnswer } from '@/app/_components/OwnerAnswer';
import ReadingFocus from '@/app/_components/ReadingFocus';
import { BID_CHECK, firstReadingSection, purchasedSection, type Focus } from '@/lib/reading-focus';
import type { Journey } from '@/lib/funnel';
import { trackFunnel } from '@/lib/funnel-client';
import PaidReadingPreview from '@/app/_components/PaidReadingPreview';
import type { PaidPreview } from '@/lib/paid-preview';
import TaekilAccess from '@/app/_components/TaekilAccess';
import { Fragment, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { type BuyerState } from '@/app/_components/BuyerFields';
import { preloadKcp } from '@/app/_components/kcpPay';
import { won } from '@/lib/constants';
import { recordReport } from '@/lib/vault';
import { getTok, tokParam, setTok } from '@/lib/rtok';
import { offerFor, needsLongCycle } from '@/lib/offers';
import { CAT_INFO, isCatKey, productOfMk, catUI } from '@/lib/report-categories';
import WonGuk, { type Pillar } from '@/app/_components/WonGuk';
import YearBar from '@/app/_components/YearBar';
import { markResultSeen } from '@/app/_components/AddToHome';
import SiteTop from '@/app/_components/SiteTop';
import Checkout from '@/app/_components/Checkout';
import SupportLinks from '@/app/_components/SupportLinks';
import { supportHref } from '@/lib/support';
import { startPurchase, requestJSON, PurchaseError, PURCHASE_PENDING, MATCHING_PURCHASE } from '@/lib/purchase-client';
import { paymentReturnState, PAYMENT_RETURN_COPY } from '@/lib/payment-status';

type Section = { mk: string; free: boolean; tier: 'free' | 'taekil' | 'full'; t: string; html: string; teaser?: string; passLock?: boolean };
type Result = { solo?:boolean;hasGender?:boolean; consultation?:import('@/lib/owner-concern').Consultation; asOf?:string; continuedFrom?:import('@/lib/report-categories').CatKey; invite?:Invitation; book?:OwnerBook; token?:string; months?: DecisionMonths; quote?: QuoteExample; rhythm?: OwnerCycle; focus?: Focus | null; journey?: Journey | null; reportId: string; title: string; unlocked: boolean; level?: number; mine?: boolean; admin?: boolean; cat?: string | null; wonguk?: Pillar[]; hero?: any; gauge?: any; sections: Section[]; purchasePreview?: PaidPreview | null; meta?: { chapters: number; items: number }; selYear?: number; seun?: { hanja: string; rel: string; tilt: number } };

export default function ReportView({ params }: { params: { id: string } }) {
  useEffect(() => { preloadKcp(); }, []);
  const [payNote, setPayNote] = useState<{ justPaid?: boolean; kind: 'ok' | 'stuck' | 'cancel' | 'failed'; text: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const paying = useRef(false);
  const id = params.id;
  const [res, setRes] = useState<Result | null>(null);
  const [modal, setModal] = useState(false);
  const [orderGender,setOrderGender]=useState<{reportId:string;gender:'M'|'F'}>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [consent, setConsent] = useState(false);
  // 결제 창 구매자 칸(로그인 대신 휴대폰 번호, 2026-10-23)
  const [buyer, setBuyer] = useState<BuyerState>({ name: '', phone: '', agree: false });
  const setBuyerPart = (p: Partial<BuyerState>) => setBuyer(b => ({ ...b, ...p }));
  // 카테고리 없는 리포트에서 손님이 고른 상품(결제 직전까지만 들고 있는다)
  const [pending, setPending] = useState<string | undefined>(undefined);
  const sku = 'full' as const;
  const level = res?.level ?? (res?.unlocked ? 2 : 0);
  const catInfo = offerFor({cat:res?.cat??undefined,solo:res?.solo});
  const bidCheck = res?.focus?.id === BID_CHECK.id;
  const answer = firstAnswer(res?.purchasePreview, res?.focus);
  const offerPurchase = level < (res?.cat === 'sajeong' ? 1 : 2);


  async function load() {
    setChecking(true); setErr('');
    const sp = new URLSearchParams(location.search);
    const returned = paymentReturnState(sp.get('paid'), sp.get('why'));
    const uncertain = returned === 'pending';
    if (uncertain) setRecovery(true);
    if (returned) setPayNote({ kind: uncertain ? 'stuck' : returned === 'cancelled' ? 'cancel' : 'failed', text: PAYMENT_RETURN_COPY[returned].text });
    try {
      const urlT = sp.get('t');
      const { ok, data } = await requestJSON('/api/report/get?id=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(tokParam(id, urlT)) + readingYearParam(id));
      if (!ok || !data?.sections) throw new Error('report_unavailable');
      setRes(data); markResultSeen();
      if (returned && !data.unlocked) trackFunnel(data.journey, returned === 'cancelled' ? 'payment_cancel' : returned === 'pending' ? 'payment_pending' : 'payment_error', data.admin);
      if (data.mine && !data.admin) {
        if (urlT) setTok(id, urlT);
        try {
          const path=receiptPath(new URL(location.href),id,getTok(id),!!data.unlocked);
          if(path && path!==location.pathname+location.search+location.hash) history.replaceState(history.state,'',path);
          if (urlT && !new URLSearchParams(location.search).has('t')) window.dispatchEvent(new Event('nk:report-url-clean'));
        } catch { /* 브라우저 주소 변경이 차단돼도 본문을 연다. */ }
        recordReport({ id, cat:isCatKey(data.cat)?data.cat:undefined, catalogVersion:data.catalogVersion, solo:data.solo, label:data.title, when:Date.now(), unlocked:!!data.unlocked });
      }
      if (data.unlocked && data.mine && !data.admin && sp.get('paid')==='1') gaPurchaseDone();
      if (data.unlocked && !data.admin) { setRecovery(false); setModal(false); setPayNote({ kind: 'ok', justPaid:sp.get('paid')==='1', text:'추가 결제 없이 내 사주 보관함에서 다시 읽을 수 있습니다.' }); }
      else if (uncertain) setPayNote({ kind: 'stuck', text: PURCHASE_PENDING });
      return data as Result;
    } catch (e) { setErr('보관한 풀이를 불러오지 못했어요. 결제하셨다면 다시 결제하지 말고 아래에서 내역을 확인해 주세요.'); if (uncertain) setPayNote({ kind: 'stuck', text: PURCHASE_PENDING }); return null; }
    finally { setChecking(false); }
  }
  useEffect(() => { setRes(null); setPayNote(null); setRecovery(false); load(); /* eslint-disable-next-line */ }, [id]);

  async function switchYear(y: number) {
    if (!res || busy) return;
    setBusy(true);
    try {
      const next=await readingForYear(id,y,tokParam(id,new URLSearchParams(location.search).get('t')),level);
      setRes(prev => prev?.reportId===next.reportId ? {...prev,...next}:prev);
    } finally { setBusy(false); }
  }

  // pending은 카테고리 없이 만들어진 리포트를 결제할 때 손님이 고른 상품.
  // 서버가 needs 를 검증하고 금액도 서버가 정한다 — 여기서 보낸 값은 '무엇을 살지'일 뿐이다.
  const orderProduct=catInfo ?? (isCatKey(pending) ? CAT_INFO[pending] : null);
  usePaymentReturn(paying,setBusy,setRecovery);
  const via=isCatKey(res?.continuedFrom)&&isCatKey(res?.cat)?{source_product:res.continuedFrom,next_product:res.cat}:undefined;
  async function pay(chosen: 'taekil' | 'full', differentSubject: boolean, strategyAmount?:number, gender?:'M'|'F') {
    if (paying.current || recovery || res?.mine===false) return;
    paying.current = true; setBusy(true); setErr('');
    let confirmed = false, leaving = false;
    try {
      const outcome = await startPurchase({ reportId:id, t:tokParam(id,new URLSearchParams(location.search).get('t')), sku: chosen, cat: pending, buyerName: buyer.name, buyerPhone: buyer.phone, agree: buyer.agree, differentSubject, strategyAmount, gender }, res?.journey, strategyAmount ?? orderProduct?.price ?? 0,via);
      if (outcome === 'redirect') { leaving=true; return; }
      if (outcome === 'cancelled') { setErr('결제창을 닫았습니다. 무료 결과는 그대로 볼 수 있습니다.'); return; }
      confirmed = true;
      const loaded = await load();
      if (!loaded || (loaded.level ?? 0) < (chosen === 'taekil' ? 1 : 2)) throw new PurchaseError(PURCHASE_PENDING, true);
      setModal(false);setPayNote({kind:'ok',justPaid:true,text:'구매한 풀이가 열렸습니다.'});
    } catch (e) { const recover = confirmed || (e instanceof PurchaseError && e.recover); setErr(e instanceof Error ? e.message : PURCHASE_PENDING); setRecovery(recover); if (recover && (!(e instanceof Error) || e.message!==MATCHING_PURCHASE)) setPayNote({ kind: 'stuck', text: PURCHASE_PENDING }); }
    finally { if (!leaving) { setBusy(false); paying.current = false; } }
  }
  function openModal(_e?: unknown) {
    if(via && !res?.admin && !recovery) gaEvent('next_checkout_open',via);
    if (!recovery) setErr('');
    setModal(true);
  }

  // 첫 장만 펼친다 — ReadingForm 과 같은 규칙
  const [expanded, setExpanded] = useState<number[]>([]);
  useEffect(() => {
    if (!res) return;
    const first = (level>0 ? purchasedSection : firstReadingSection)(res.sections,res.focus);
    setExpanded(first >= 0 ? [first] : []);
    trackFunnel(res.journey, res.sections.some(s => !s.free && !!s.html) ? 'paid_open' : 'free_result', res.admin);
  }, [res, level]);
  usePurchaseNotice(payNote?.kind==='ok' && !checking && !modal,'purchase-status');
  const toggleSec = (i: number) => setExpanded(ex => ex.includes(i) ? ex.filter(x => x !== i) : [...ex, i]);

  if (res?.mine===false && !res.admin) {
    return <div className="app home easy-vault"><SiteTop />
      <div className="purchase-notice vault-recovery">
        <h1>내 사주를 찾고 계신가요?</h1>
        <p>이 기기에서 풀이 주인을 확인할 수 없어요. 결제하셨다면 구매할 때 쓴 성함과 휴대폰 번호로 다시 열 수 있습니다. 추가 결제는 필요 없어요.</p>
        <div className="purchase-actions"><Link href="/find">결제한 사주 다시 찾기 →</Link></div>
        <p><Link href="/#card">내 생년월일로 무료 풀이 시작하기</Link></p>
      </div></div>;
  }

  if (res && (level >= 2 || (level >= 1 && res.cat === 'sajeong') || (res.cat === 'balju' && res.sections.some(s=>s.mk==='處' && s.passLock===false))) && !res.sections.some(s=>s.passLock)) {
    return <PaidBook data={res} cat={res.cat} level={level} busy={busy} switchYear={switchYear}
      justPaid={payNote?.justPaid} noticeId="purchase-status" />;
  }

  return (
    <div className="app">
      <SiteTop />
      <div className="hero"><h1>{catInfo ? catInfo.name : '사주 리포트'}</h1>
        <p className="no-print"><Link href="/vault" style={{ color: 'var(--navy)', textDecoration: 'underline' }}>← 내 사주 보관함</Link></p></div>
      <div className="wrap">
        {err && !modal && payNote?.kind!=='stuck' && <div className="errbox" role="alert">{err}</div>}
        {payNote && <div tabIndex={-1} id="purchase-status" className={'purchase-notice no-print ' + (payNote?.kind ?? '')} role="status">
          {checking ? <TigerBusy>확인 중</TigerBusy> : payNote?.kind === 'ok' && <TigerScene mood="celebrate" />}
          <h2>{checking ? '결제 내역을 확인하고 있습니다' : payNote?.kind === 'ok' ? (payNote.justPaid ? '결제가 완료됐습니다' : '구매한 사주 다시 보기') : payNote?.kind === 'stuck' ? PAYMENT_RETURN_COPY.pending.title : payNote?.kind === 'cancel' ? PAYMENT_RETURN_COPY.cancelled.title : PAYMENT_RETURN_COPY.failed.title}</h2>
          {!checking && payNote && <><p>{payNote.text}</p>
          <div className="purchase-actions">
            {payNote?.kind !== 'ok' && <Link href="/find">구매 기록 확인하기</Link>}
            {payNote?.kind !== 'ok' && <button type="button" disabled={checking} onClick={() => load()}>결제 상태 다시 확인</button>}
            {payNote?.kind === 'ok' && <button type="button" onClick={() => { const index = res ? purchasedSection(res.sections, res.focus) : -1; if (index >= 0) setExpanded([index]); requestAnimationFrame(()=>{
                const target=document.getElementById(index >= 0 ? 'report-section-' + index : 'rep');
                target?.querySelector<HTMLElement>('button.hd')?.focus({preventScroll:true});
                target?.scrollIntoView({block:'start', behavior:'instant'});
              }); }}>상세 풀이 읽기</button>}
            <Link href="/vault">내 사주 보관함</Link>{payNote?.kind !== 'ok' && <Link prefetch={false} href={supportHref('pay', id)}>결제 문의하기</Link>}
          </div></>}
        </div>}
        {err && !res && !payNote && <div className="purchase-notice"><h2>다시 여는 방법을 선택해주세요</h2><p>결제할 때 입력한 성함과 휴대폰 번호로 구매 기록을 찾을 수 있습니다.</p><div className="purchase-actions"><button disabled={checking} onClick={() => load()}>다시 불러오기</button><Link href="/find">결제한 사주 다시 찾기</Link><Link href="/vault">내 사주 보관함</Link></div></div>}
        {payNote?.kind!=='stuck' && <>
        {res && level===0 && hasBasicReading(res.cat) && <BasicReading cat={res.cat} data={res} switchYear={switchYear} bidCheck={bidCheck}
          onOpen={()=>openModal()} busy={busy || checking}/>}
        {res && level===0 && !answer && isCatKey(res.cat) && !hasBasicReading(res.cat) && <ReadingOpening cat={res.cat} pillars={res.wonguk}/>}
        {res && !hasBasicReading(res.cat) && answer && <OwnerAnswer preview={answer} focus={res.focus} />}
        {res && !(level===0 && hasBasicReading(res.cat)) && (
          <div className="rcols" id="rep">
            {(res.months || res.sections.some(s=>!!s.html && (s.mk==="伴役" || s.mk==="年一"))) && <OwnerShortcuts sections={res.sections} setExpanded={setExpanded} />}
            {res.months && <DecisionCalendar key={res.reportId} months={res.months} focus={res.focus?.id} />}
            <div className="rleft">
            {res.hero && (
              <div className="rhero">
      <ReadingArt category={res.cat} />
                <div className="hl" dangerouslySetInnerHTML={{ __html: res.hero.headline }} />
                <div className={'num' + (res.hero.big && res.hero.big.length > 2 ? ' numtx' : '')} style={{ color: res.hero.up ? 'var(--krds-color-light-primary-60)' : 'var(--krds-color-light-primary-60)' }}>{res.hero.big ?? res.hero.score}<span style={{ fontSize: 'var(--krds-pc-font-size-heading-medium)' }}>{res.hero.unit ?? '점'}</span></div>
                <div className="lab">{res.hero.label}</div><div className="sub2">{res.hero.sub}</div>
              </div>
            )}
            {res.wonguk && res.wonguk.length > 0 && <WonGuk p={res.wonguk} />}
            <OwnerRhythm rhythm={res.rhythm} focus={res.focus?.id} />
            </div>
            <div className="rright">
            <ReadingFocus focus={answer ? null : res.focus} onRead={() => { const i = firstReadingSection(res.sections, res.focus); setExpanded(i >= 0 ? [i] : []); requestAnimationFrame(() => document.getElementById('report-section-' + i)?.scrollIntoView({ block: 'start', behavior: 'smooth' })); }} />
            {/* 관리자는 결제 없이 전부 열린다. 표시가 없으면 결제가 그냥 넘어가는 줄 안다(2026-10-21 실제로 그렇게 보였다). */}
            {res.admin && (
              <div className="adminview no-print">
                관리자 열람 중: 결제 없이 전부 열려 보입니다. 손님에게는 잠겨 보이니, 결제 화면은 시크릿 창에서 확인하는 편이 낫습니다.
              </div>
            )}
            <div className="rephd">{res.title}</div>
            {res.sections.some(sec => sec.mk === '率') && <TaekilAccess unlocked={level >= 1} bidCheck={bidCheck} />}
            {catUI(res.cat ?? undefined).yearBar && res.selYear && <YearBar year={res.selYear} hanja={res.seun?.hanja} busy={busy} onChange={switchYear} />}
            {(() => { const total = res.sections.length; const opened = res.sections.filter(s => (RANK[s.tier] ?? 2) <= level && s.html).length;
              return (
                <div className="rtoc">
                  <ReadingMeter open={opened} total={total} />
                  <span>열린 장의 제목을 누르면 펼쳐집니다</span>
                </div>
              ); })()}
            {!answer && (res.purchasePreview || (catInfo && readingOrder(res.sections,level).some(x=>x.access==='locked'))) && <a className="prp-jump no-print" href="#paid-reading-preview">유료 풀이에 추가되는 내용과 가격 ↓</a>}
            {readingOrder(res.sections, level).map(({ sec, i, access, first, last, count }) => {
              const rank = RANK[sec.tier] ?? 2;
              const open = rank <= level && !!sec.html;
              const locked = rank > level;
                // 고른 상품은 하나의 구매 안내로 묶는다. 목차만 보내고 본문은 결제 확인 후 읽는다.
                if (locked && isCatKey(res.cat)) {
                  if (!first) return null;
                  const list=readingOrder(res.sections,level);
                  return <PaidReadingPreview key={i} pillars={res.wonguk} cat={res.cat} excerptShown={!!answer}
                    question={res.focus?.open ? undefined : res.focus?.question} hasFree={list.some(x=>x.access==='free')} chapters={list.filter(x=>x.access==='locked').map(x=>x.sec.t)}
                    journey={res.journey} admin={res.admin} preview={res.purchasePreview} busy={busy || checking}
                    onOpen={()=>openModal()} />;
                }
              const prod = productOfMk(sec.mk);
              const pPrice = catInfo ? catInfo.price : (prod?.price ?? 0);
              const pName = catInfo ? catInfo.name : (prod?.name ?? '개별 상품');
              // 예전엔 여기서 /reading?cat=... 으로 되돌려 보냈다. 생년월일을 이미 받아놓고
              // 폼을 처음부터 다시 시키는 셈이라, 그 자리에서 결제되게 바꿨다.
              const openThis = (e?: any) => { if (!catInfo && prod) setPending(prod.key); openModal(e); };
              return (
                <Fragment key={i}>
                {first && <ChapterHeading access={access} count={count} product={catInfo} />}
                {res.purchasePreview && first && access === 'locked' && <PaidReadingPreview excerptShown={!!answer} journey={res.journey} admin={res.admin} preview={res.purchasePreview} busy={busy || checking} onOpen={() => {
                  if (!catInfo) setPending(res.purchasePreview!.cat); openModal();
                }} />}
                <div id={'report-section-' + i} className={'sec' + (open && expanded.includes(i) ? ' open' : '') + (locked ? ' locked' : '')} style={{ animationDelay: Math.min(i * 55, 440) + 'ms' }}>
                  <ReadingSectionTitle title={sec.t} index={i} access={access} expanded={expanded.includes(i)}
                    days={sec.mk === '率' ? (level >= 1 ? 30 : 7) : undefined} onToggle={() => toggleSec(i)} />
                  <div className="bd" id={`report-content-${i}`}>{sec.html && res.focus?.mk === sec.mk && <p className="focus-chapter-question">처음 궁금했던 질문 · {res.focus.question}</p>}{sec.html ? <>
                        <div dangerouslySetInnerHTML={{ __html: sec.html }} />
                        {sec.mk==='策' && open && <CashRunway key={res.reportId}/>}
                        {sec.mk === '財' && res.quote && <QuotePractice key={res.reportId} example={res.quote} />}
                      </>
                    : !locked ? null : (<div className="teaser"><div className="ttx" dangerouslySetInnerHTML={{ __html: sec.teaser || '상세 리포트를 구매하면 이 장의 전체 내용이 열립니다.' }} />
                      {catInfo ? res.purchasePreview && last && <button type="button" className="tlink chapter-total" onClick={openThis}>{pName} {count}장 구매 확인 · {won(pPrice)}</button> : <button className="tunlock" onClick={openThis}>{`${pName} 구매 확인 · ${won(pPrice)}`} →</button>}</div>)}</div>
                </div>
                </Fragment>
              );
            })}
            {res.cat==='balju' && offerPurchase && res.sections.some(s=>s.passLock) &&
              <PaidReadingPreview pillars={res.wonguk} cat="balju" busy={busy || checking} onOpen={()=>openModal()} />}
            {level >= 1 && res.sections?.some((s: any) => s.mk === "率") && <div className="unlocked-note">✓ 결제 확인됨 · 오늘부터 30일 투찰 길일과 유리한 시진이 전부 열렸습니다</div>}
            {/* 본인 리포트에서만 후기를 청한다: 공유받은 사람은 아직 써 본 게 아니다 */}
            {res.mine && (
              <p className="no-print" style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.7, textAlign: 'center', margin: '16px 0 0' }}>
                사용해 본 의견을 들려주세요. <Link href="/review#review-write" style={{ color: 'var(--navy)', fontWeight: 'var(--krds-font-weight-bold)' }}>후기 남기기</Link>
              </p>
            )}
            <InviteShare place="report" invite={res.invite}/>
            <SupportLinks reportId={id} />
            <ReportDownload asOf={res.asOf} id={res.reportId} token={res.token} year={res.selYear} paid={level>0} />
            <div className="print-only pfoot" style={{ display: 'none' }}>낙찰사주 · {catInfo?.name ?? '사주 리포트'} · 명리 기반 참고 정보</div>
            {offerPurchase && <div className="no-print" style={{ textAlign: 'center', fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', marginTop: 6 }}>상품을 열면 잠긴 섹션까지 담아 PDF로 저장됩니다</div>}
            </div>
          </div>
        )}
        </>}
        {!res && !err && !payNote && <TigerLoader label="보관한 사주를 불러오고 있어요" />}
      </div>

      {modal && <Checkout cat={isCatKey(res?.cat)?res.cat:isCatKey(pending)?pending:undefined} needsGender={needsLongCycle(res?.cat??pending)&&!res?.hasGender} adviceQuestion={res?.consultation?.current.bridge?.issue ?? res?.consultation?.current.paidTitle ?? res?.purchasePreview?.advice?.question} journey={res?.journey} focus={res?.focus} admin={res?.admin} reportId={id} reportToken={tokParam(id,new URLSearchParams(location.search).get('t'))} name={orderProduct?.name ?? '선택한 풀이'}
        price={orderProduct?.price ?? 0} subject={via ? CAT_INFO[via.source_product].name+'와 같은 대표님의 출생 정보' : res?.title}
        initialGender={orderGender?.reportId===id?orderGender.gender:undefined} onGenderChange={gender=>setOrderGender({reportId:id,gender})}
        ownerStage={res?.purchasePreview?.ownerStage} selectedConcern={res?.consultation?.current.question}
        details={((bidCheck || answer) && res?.purchasePreview ? res.purchasePreview.next : orderProduct?.gives) ?? ['선택한 상품의 유료 풀이가 열립니다']}
        buyer={buyer} setBuyer={setBuyerPart} consent={consent} setConsent={setConsent} busy={busy || checking}
        error={err} recovery={recovery} onPay={(different,amount,gender) => pay(sku,different,amount,gender)} onClose={() => setModal(false)} onCheck={() => load()} />}

    </div>
  );
}
