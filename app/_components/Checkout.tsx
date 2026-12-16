'use client';
import { TigerBusy, TigerGlyph } from '@/app/_components/TigerMotion';
import { trackFunnel } from '@/lib/funnel-client';
import type { Journey } from '@/lib/funnel';
import type { Focus } from '@/lib/reading-focus';
import { useEffect, useRef, useState } from 'react';
import { preloadKcp } from './kcpPay';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import BuyerFields, { type BuyerState } from './BuyerFields';
import { buyerInputError } from '@/lib/buyer-input';
import { purchaseGuide } from '@/lib/purchase-guide';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { PURCHASE_PENDING } from '@/lib/purchase-client';
import './checkout.css';
import { supportHref } from '@/lib/support';

type Props = { onEdit?:()=>void;  journey?: Journey | null; focus?: Focus | null; adviceQuestion?: string; admin?: boolean; reportId?: string; name: string; price: number; details: string[]; subject?: string; buyer: BuyerState; setBuyer: (p: Partial<BuyerState>) => void; consent: boolean; setConsent: (v: boolean) => void; busy: boolean; error: string; recovery: boolean; onPay: () => void; onClose: () => void; onCheck: () => void };

export default function Checkout(p: Props) {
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
  const [validation, setValidation] = useState('');
  const [invalid,setInvalid] = useState('');
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; box.current?.focus();
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  function submit(e: React.FormEvent) {
    e.preventDefault(); if (p.busy || p.recovery) return;
    const error = buyerInputError(p.buyer.name, p.buyer.phone) || (!p.buyer.agree ? '개인정보 수집·이용 동의를 확인해주세요.' : !p.consent ? '결제 및 이용약관 동의를 확인해주세요.' : '');
    setValidation(error);
    if (error) {
      const id = !p.buyer.name.trim() ? 'by-name' : buyerInputError(p.buyer.name,p.buyer.phone) ? 'by-phone' : !p.buyer.agree ? 'by-agree' : 'by-terms';
      setInvalid(id);
      requestAnimationFrame(() => {
        const target=box.current?.querySelector<HTMLInputElement>('#'+id);
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:'center'});
      });
      return;
    }
    p.onPay();
  }
  useEffect(()=>{
    if(!p.busy && (p.error || p.recovery)) box.current?.querySelector<HTMLElement>('[role=alert]')?.focus();
  },[p.busy,p.error,p.recovery]);
  const key=(Object.keys(CAT_INFO) as CatKey[]).find(k=>CAT_INFO[k].name===p.name);
  const guide=key ? purchaseGuide[key] : null;
  const includes = <ul>{p.details.map(x => <li key={x}>{x}</li>)}</ul>;
  return createPortal(<div className="checkout-overlay" onClick={e => { if (e.target === e.currentTarget && !p.busy) close(); }}>
    <div className="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title" ref={box} tabIndex={-1} onKeyDown={e => {
      if (e.key === 'Escape' && !p.busy) close();
      if (e.key !== 'Tab') return;
      const nodes = Array.from(box.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),summary') ?? []).filter(x=>x.getClientRects().length>0);
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }}>
      <div className="checkout-top"><span><TigerGlyph /> 주문 확인 → 카드 결제 → 풀이 보기</span><button type="button" aria-label="결제 창 닫기" disabled={p.busy} onClick={()=>close()}>×</button></div>
      <h2 id="checkout-title">{p.recovery ? '결제 내역 확인' : '주문 내용 확인'}</h2>
      <div className="checkout-order">
        <div className="easy-order-title"><b>{p.name}</b><strong>{won(p.price)}</strong></div>
        <p className="easy-order-once">한 번만 결제 · 부가세 포함 · 자동 갱신 없음</p>
        {p.subject && <p className="order-subject">{p.subject} {p.onEdit && <button type="button" disabled={p.busy} onClick={()=>{
          close();
          p.onEdit?.();
        }}>정보 수정</button>}</p>}
        {guide && <p className="checkout-bundle">{guide.benefit}</p>}
        {p.focus && <p className="checkout-question"><b>내 질문</b> {p.focus.question}</p>}
        {p.adviceQuestion && <p className="checkout-question"><b>이어서 볼 질문</b> {p.adviceQuestion}</p>}
        {guide?.limit && <p className="checkout-limit">{guide.limit}</p>}
        {guide ? <details><summary>상세 구성 확인</summary>{includes}</details> : includes}
      </div>
      {!p.recovery && <p className="checkout-access">{guide ? '카드 승인 즉시 풀이가 열립니다. 나중에는 내 사주 보관함에서 다시 보세요.' : '카드 승인 후 구매한 서비스에서 확인하세요.'}</p>}
      <form onSubmit={submit}>
        {!p.recovery && <fieldset disabled={p.busy}>
          <h3>구매자 정보</h3>

          <BuyerFields v={p.buyer} invalid={validation ? invalid : ''} message={validation} set={v => { setValidation(''); p.setBuyer(v); }} />
          <label className="consent"><input type="checkbox" id="by-terms" aria-required="true" aria-invalid={!!validation && invalid==='by-terms'} aria-describedby={validation && invalid==='by-terms'?'checkout-error':undefined} checked={p.consent} onChange={e => { setValidation(''); p.setConsent(e.target.checked); }} /><span>[필수] 결제 및 <Link href="/terms" className="legal-link" target="_blank" rel="noopener noreferrer">이용약관</Link>·<Link href="/privacy" className="legal-link" target="_blank" rel="noopener noreferrer">개인정보처리방침</Link>에 동의합니다. (열람 후 청약철회 제한 · <Link href="/refund" className="legal-link" target="_blank" rel="noopener noreferrer">환불 기준·요청 방법</Link>)</span></label>
          {validation && invalid==='by-terms' && <div id="checkout-error" className="errbox" role="alert">{validation}</div>}
        </fieldset>}
        {(p.error || p.recovery) && <div className="errbox" role="alert" tabIndex={-1}>{p.error || PURCHASE_PENDING}</div>}
        {p.recovery ? <div className="purchase-actions"><Link href="/find">구매 기록 확인하기</Link><button type="button" disabled={p.busy} onClick={p.onCheck}>결제 상태 다시 확인</button><Link prefetch={false} href={supportHref('pay', p.reportId)}>결제·열람 문제 문의</Link></div> : <><button className="paygo" type="submit" disabled={p.busy || !p.price}>{p.busy ? <TigerBusy>결제 결과를 확인하고 있습니다…</TigerBusy> : `${won(p.price)} 카드 결제창 열기`}</button><p className="checkout-help">다음 화면에서 카드를 승인해야 결제됩니다.</p></>}
      </form>
      <button className="checkout-back" type="button" disabled={p.busy} onClick={()=>close()}>무료 결과로 돌아가기</button>
      <Link className="checkout-find" href="/find">이미 구매하셨나요? 결제한 사주 다시 찾기 →</Link>
    </div>
  </div>, document.body);
}
