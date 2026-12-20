'use client';
import { TigerBusy, TigerGlyph } from '@/app/_components/TigerMotion';
import { trackFunnel } from '@/lib/funnel-client';
import type { Journey } from '@/lib/funnel';
import type { Focus } from '@/lib/reading-focus';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { preloadKcp } from './kcpPay';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import BuyerFields, { type BuyerState } from './BuyerFields';
import { buyerInputError, normName } from '@/lib/buyer-input';
import { purchaseGuide } from '@/lib/purchase-guide';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { MATCHING_PURCHASE, POSSIBLE_PURCHASE, PURCHASE_PENDING } from '@/lib/purchase-client';
import './checkout.css';
import { supportHref } from '@/lib/support';

type Props = {
  journey?: Journey | null; focus?: Focus | null; adviceQuestion?: string;
  admin?: boolean; reportId?: string;
  name: string; price: number; details: string[]; subject?: string;
  buyer: BuyerState; setBuyer: (p: Partial<BuyerState>) => void;
  consent: boolean; setConsent: (v: boolean) => void;
  busy: boolean; error: string; recovery: boolean;
  onPay: (differentSubject: boolean) => void; onClose: () => void; onCheck: () => void; onEdit?: () => void;
};

export default function Checkout(p: Props) {
  const matchingPurchase = p.error === MATCHING_PURCHASE;
  const possiblePurchase = p.error === POSSIBLE_PURCHASE;
  const [differentSubject, setDifferentSubject] = useState(false);
  const recovery = p.recovery || matchingPurchase;
  const hasPrice = Number.isSafeInteger(p.price) && p.price > 0;
  const pushed = useRef(false);
  const close = (back = false) => {
    if (p.busy) return;
    trackFunnel(p.journey, 'checkout_close', p.admin);
    p.setConsent(false);
    p.setBuyer({ agree: false });
    if (!back && pushed.current && history.state?.orderSheet) {
      pushed.current = false;
      history.back();
    }
    p.onClose();
  };
  const latest = useRef(close);
  latest.current=close;
  useEffect(() => {
    preloadKcp();
    // No personal fields in history. The phone Back button should first dismiss the order sheet.
    if (!history.state?.orderSheet) {
      try {
        history.pushState({...history.state,orderSheet:true},'',location.href);
        pushed.current=true;
      } catch { /* Some in-app browsers disable history writes. The close buttons still work. */ }
    } else pushed.current=true;
    function pop() {
      if (!pushed.current || history.state?.orderSheet) return;
      pushed.current=false;
      latest.current(true);
    }
    window.addEventListener('popstate',pop);
    return ()=>window.removeEventListener('popstate',pop);
  },[]);
  useEffect(() => { trackFunnel(p.journey, 'checkout_open', p.admin); }, [p.journey?.id, p.admin]);
  const box = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLDivElement>(null);
  const [validation, setValidation] = useState<{ id: string; text: string } | null>(null);
  // Approval may dismiss the previous sheet in its parent without calling close().
  // Keep the buyer's contact fields, but never carry consent into a new purchase.
  useLayoutEffect(() => {
    if (p.consent) p.setConsent(false);
    if (p.buyer.agree) p.setBuyer({ agree: false });
  }, [p.name, p.price]);
  useLayoutEffect(() => {
    setDifferentSubject(false);
  }, [p.reportId, p.name, p.price, p.subject, possiblePurchase, p.buyer.name, p.buyer.phone]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    // Keep the page behind the sheet out of the tab order. Leave the payment
    // provider's separate iframe and controls outside this selector.
    const background = document.querySelectorAll<HTMLElement>('body > :is(.shell,.btab,.site-skip-link,.a2hs):not([inert])');
    background.forEach(el => { el.inert = true; });
    document.body.style.overflow = 'hidden';
    box.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      background.forEach(el => { el.inert = false; });
      previous?.focus({ preventScroll: true });
    };
  }, []);
  // Some mobile keyboards shrink only the visual viewport. Leave enough room to
  // scroll the last field above them without resizing the sheet on pinch zoom.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => {
      const inset = viewport.scale === 1 && viewport.height > 0 ? Math.max(0, window.innerHeight - viewport.height) : 0;
      box.current?.style.setProperty('--keyboard-inset', inset + 'px');
      const field = document.activeElement;
      if (inset && field instanceof HTMLInputElement && box.current?.contains(field)) {
        field.scrollIntoView({ block: 'nearest' });
      }
    };
    resize();
    viewport.addEventListener('resize', resize);
    return () => viewport.removeEventListener('resize', resize);
  }, []);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (p.busy || recovery || !hasPrice) return;
    const inputError = buyerInputError(p.buyer.name, p.buyer.phone);
    const error = inputError || (!p.buyer.agree ? '개인정보 수집·이용 동의를 확인해주세요.' : !p.consent ? '결제 및 이용약관 동의를 확인해주세요.' : '');
    if (error) {
      const id = !normName(p.buyer.name) ? 'by-name' : inputError ? 'by-phone' : !p.buyer.agree ? 'by-agree' : 'by-terms';
      setValidation({ id, text: error });
      requestAnimationFrame(() => {
        const target = box.current?.querySelector<HTMLInputElement>('#' + id);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: 'center' });
      });
      return;
    }
    setValidation(null);
    if (possiblePurchase && !differentSubject) {
      box.current?.querySelector<HTMLInputElement>('#by-other')?.focus();
      return;
    }
    setDifferentSubject(false);
    p.onPay(possiblePurchase && differentSubject);
  }
  useEffect(() => {
    if (!p.busy && (p.error || recovery)) {
      notice.current?.focus({ preventScroll: true });
      notice.current?.scrollIntoView({ block: 'center' });
    }
  }, [p.busy, p.error, recovery]);

  function handleKey(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && !p.busy) {
      e.stopPropagation();
      close();
    }
    if (e.key !== 'Tab') return;
    const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a[href],button:enabled,input:enabled,summary'))
      .filter(x => x.getClientRects().length > 0);
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (!first) { e.preventDefault(); return; }
    if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  const key = (Object.keys(CAT_INFO) as CatKey[]).find(k => CAT_INFO[k].name === p.name);
  const guide = key ? purchaseGuide[key] : null;
  const access = guide
    ? '승인 즉시 풀이가 열립니다. 나중에는 내 사주 보관함에서 다시 볼 수 있어요.'
    : p.name === '발주처 프리미엄 패스'
      ? '카드 승인 후 발주처를 선택하면 상세 풀이를 볼 수 있어요.'
      : '카드 승인 후 구매한 서비스에서 확인하세요.';
  const includes = <ul>{p.details.map(x => <li key={x}>{x}</li>)}</ul>;
  const termError = validation?.id === 'by-terms';
  return createPortal(<div className="checkout-overlay" onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title" aria-describedby="checkout-product"
      ref={box} tabIndex={-1} onKeyDown={handleKey}>
      <div className="checkout-top">
        <h2 id="checkout-title"><TigerGlyph />{recovery ? '결제 내역 확인' : '주문 내용 확인'}</h2>
        <button type="button" aria-label="결제 창 닫기" disabled={p.busy} onClick={() => close()}>×</button>
      </div>
      <div className="checkout-order">
        <div className="easy-order-title" id="checkout-product"><b>{p.name}</b> {hasPrice && <strong>{won(p.price)}</strong>}</div>
        {!recovery && hasPrice && <p className="easy-order-once">한 번만 결제 · 부가세 포함 · 자동 갱신 없음</p>}
        {p.subject && <div className="order-subject">
          <span>{p.subject}</span>
          {p.onEdit && !recovery && <button type="button" disabled={p.busy} onClick={() => {
            close();
            p.onEdit?.();
          }}>정보 수정</button>}
        </div>}
        {!recovery && hasPrice && <>
          {guide?.free && <p className="checkout-question"><b>무료 범위</b> {guide.free}</p>}
          {guide ? <p className="checkout-bundle"><b>구매 후 추가</b> {guide.benefit}</p> : includes}
          {p.name === '발주처 프리미엄 패스' && <p className="checkout-limit">이미 패스가 있나요? 회원은 구매한 계정으로 로그인하고, 비회원은 <Link href="/find">구매 기록 찾기</Link>에서 확인해 주세요.</p>}
          {p.focus && <p className="checkout-question"><b>내 질문</b> {p.focus.question}</p>}
          {p.adviceQuestion && p.focus?.question !== p.adviceQuestion && <p className="checkout-question"><b>이어서 볼 질문</b> {p.adviceQuestion}</p>}
          {guide?.limit && <p className="checkout-limit">{guide.limit}</p>}
          {guide && p.details.length > 0 && <details><summary>카드 승인 후 바로 열리는 항목</summary>{includes}</details>}
        </>}
      </div>
      {recovery ? <>
        <div className="checkout-notice checkout-recovery" role="alert" tabIndex={-1} ref={notice}>{p.error || PURCHASE_PENDING}</div>
        <div className="purchase-actions">
          {matchingPurchase ? <>
            <Link href="/vault">내 사주 보관함 열기</Link>
            <Link href="/find">구매 기록 찾기</Link>
          </> : <>
            <Link href="/find">구매 기록 확인하기</Link>
            <button type="button" disabled={p.busy} onClick={p.onCheck}>{p.busy ? '결제 상태 확인 중…' : '결제 상태 다시 확인'}</button>
          </>}
          <Link prefetch={false} href={supportHref('pay', p.reportId)}>결제·열람 문제 문의</Link>
        </div>
      </> : !hasPrice ? <div className="checkout-notice" role="alert">결제 금액을 확인할 수 없습니다. 이전 화면에서 상품을 다시 선택해 주세요.</div> : <form onSubmit={submit}>
        <fieldset disabled={p.busy} aria-labelledby="buyer-title">
          <BuyerFields v={p.buyer} invalid={validation?.id ?? ''} message={validation?.text ?? ''}
            set={v => { setValidation(null); p.setBuyer(v); }} />
          <label className="consent">
            <input type="checkbox" id="by-terms" aria-required="true" aria-invalid={termError}
              aria-describedby={termError ? 'checkout-error buyer-refund' : 'buyer-refund'} checked={p.consent}
              onChange={e => { setValidation(null); p.setConsent(e.target.checked); }} />
            <span><b>[필수]</b> 결제 및 <Link href="/terms" className="legal-link" target="_blank" rel="noopener noreferrer">이용약관</Link>·<Link href="/privacy" className="legal-link" target="_blank" rel="noopener noreferrer">개인정보처리방침</Link>에 동의합니다.</span>
          </label>
          {termError && <div id="checkout-error" className="errbox" role="alert">{validation.text}</div>}
          <p className="checkout-policy" id="buyer-refund">(열람 후 청약철회 제한 · <Link href="/refund" className="legal-link" target="_blank" rel="noopener noreferrer">환불 기준·요청 방법</Link>)</p>
        </fieldset>
        {possiblePurchase && !p.busy ? <>
          <div className="checkout-notice checkout-recovery" role="alert" tabIndex={-1} ref={notice} id="by-check">
            <b>{POSSIBLE_PURCHASE}</b>
            {(key === 'daepyo' || key === 'strategy') && <p className="checkout-question">지난번에 성별을 생략했다면 구매한 책의 ‘대운과 재물의 시기’에서 성별을 선택하고 무료로 대운을 보세요.</p>}
          </div>
          <div className="purchase-actions">
            <Link href="/vault">내 사주 보관함 열기</Link>
            <Link href="/find">구매 기록 찾기</Link>
          </div>
          <label className="consent">
            <input id="by-other" type="checkbox" aria-describedby="by-check" checked={differentSubject}
              onChange={e => setDifferentSubject(e.target.checked)} />
            <span>{key === 'daepyo' ? '다른 분이거나 사업 상황이 달라 새로 구매합니다.' : '다른 분의 풀이를 새로 구매합니다.'}</span>
          </label>
        </> : p.error && !p.busy && !validation && <div className="checkout-notice" role="alert" tabIndex={-1} ref={notice}>{p.error}</div>}
        {(!possiblePurchase || differentSubject || p.busy) && <div className="checkout-payment">
          <p className="checkout-help" id="checkout-help">
            <b>{p.name} · 한 번만 결제</b>
            다음 화면에서 카드를 승인해야 결제됩니다.
          </p>
          <button className="paygo" type="submit" aria-describedby="checkout-help checkout-access" disabled={p.busy}>
            {p.busy ? <TigerBusy>결제 처리 중입니다…</TigerBusy> : `${won(p.price)} 카드 결제창 열기`}
          </button>
          <p className="checkout-access" id="checkout-access">{access}</p>
        </div>}
      </form>}
      <button className="checkout-back" type="button" disabled={p.busy} onClick={() => close()}>
        {recovery || !guide ? '이전 화면으로 돌아가기' : '무료 풀이로 돌아가기'}
      </button>
      {!recovery && !possiblePurchase && !p.busy && <Link className="checkout-find" href="/find">이미 구매했다면 결제한 사주 다시 찾기</Link>}
    </div>
  </div>, document.body);
}
