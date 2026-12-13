'use client';
import { TigerBusy, TigerGlyph } from '@/app/_components/TigerMotion';
import { trackFunnel } from '@/lib/funnel-client';
import type { Journey } from '@/lib/funnel';
import type { Focus } from '@/lib/reading-focus';
import { useEffect, useRef, useState } from 'react';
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

type Props = { journey?: Journey | null; focus?: Focus | null; admin?: boolean; reportId?: string; name: string; price: number; details: string[]; subject?: string; buyer: BuyerState; setBuyer: (p: Partial<BuyerState>) => void; consent: boolean; setConsent: (v: boolean) => void; busy: boolean; error: string; recovery: boolean; onPay: () => void; onClose: () => void; onCheck: () => void };

export default function Checkout(p: Props) {
  const close = () => {
    if (p.busy) return;
    trackFunnel(p.journey, 'checkout_close', p.admin);
    p.setConsent(false);
    p.setBuyer({ agree: false });
    p.onClose();
  };
  useEffect(() => { trackFunnel(p.journey, 'checkout_open', p.admin); }, [p.journey?.id, p.admin]);
  const box = useRef<HTMLDivElement>(null);
  const [validation, setValidation] = useState('');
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
    if (error) { requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[role="alert"]')?.focus()); return; }
    p.onPay();
  }
  const key=(Object.keys(CAT_INFO) as CatKey[]).find(k=>CAT_INFO[k].name===p.name);
  const guide=key ? purchaseGuide[key] : null;
  const owner = p.name === CAT_INFO.daepyo.name;
  const includes = <ul>{p.details.map(x => <li key={x}>{x}</li>)}</ul>;
  return createPortal(<div className="checkout-overlay" onClick={e => { if (e.target === e.currentTarget && !p.busy) close(); }}>
    <div className="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title" ref={box} tabIndex={-1} onKeyDown={e => {
      if (e.key === 'Escape' && !p.busy) close();
      if (e.key !== 'Tab') return;
      const nodes = box.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),summary');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }}>
      <div className="checkout-top"><span><TigerGlyph /> 1 구매 확인　›　2 카드 결제　›　3 열람</span><button type="button" aria-label="결제 창 닫기" disabled={p.busy} onClick={close}>×</button></div>
      <h2 id="checkout-title">{p.recovery ? '결제 내역 확인' : '주문 내용 확인'}</h2>
      <div className="checkout-order">
        <b>{p.name}</b>
        {p.subject && <p>{p.subject}</p>}
        {guide && <p className="checkout-bundle">{owner ? '사업운·금전운·계약운·동업운 모두 포함 · 6장과 열두 달 사업 수첩, 견적 계산표' : guide.benefit}</p>}
        {p.focus && <p className="checkout-question"><b>내 질문</b> {p.focus.question}</p>}
        {guide?.limit && <p className="checkout-limit">{guide.limit}</p>}
        {guide ? <details><summary>상세 구성 확인</summary>{includes}</details> : includes}
        <div className="checkout-total"><span>이번 결제 금액 · 부가세 포함</span><strong>{won(p.price)}</strong></div>
        <small>1회 결제 · 자동 갱신 없음</small>
      </div>
      {!p.recovery && <p className="checkout-access"><b>결제 후 바로 열람</b> {guide ? '보고 있던 리포트에서 상세 풀이를 읽을 수 있어요. 다시 보려면 내 리포트에서 찾으세요.' : '구매한 서비스에서 바로 확인하세요.'}</p>}
      <p className="checkout-help"><Link href="/refund" target="_blank" rel="noopener noreferrer">환불 기준·요청 방법 확인 (새 창)</Link></p>
      <form onSubmit={submit}>
        {!p.recovery && <fieldset disabled={p.busy}>
          <h3>구매자 정보</h3>
          <p className="checkout-help">구매 기록을 찾을 때 사용할 이름과 휴대폰 번호를 입력하세요.</p>
          <BuyerFields v={p.buyer} set={v => { setValidation(''); p.setBuyer(v); }} />
          <label className="consent"><input type="checkbox" checked={p.consent} onChange={e => { setValidation(''); p.setConsent(e.target.checked); }} /><span>결제 및 <Link href="/terms" className="legal-link" target="_blank" rel="noopener noreferrer">이용약관</Link>·<Link href="/privacy" className="legal-link" target="_blank" rel="noopener noreferrer">개인정보처리방침</Link>에 동의합니다. (열람 후 청약철회 제한: <Link href="/refund" className="legal-link" target="_blank" rel="noopener noreferrer">청약철회·환불 안내</Link>)</span></label>
        </fieldset>}
        {(validation || p.error || p.recovery) && <div className="errbox" role="alert" tabIndex={-1}>{validation || p.error || PURCHASE_PENDING}</div>}
        {p.recovery ? <div className="purchase-actions"><Link href="/find">구매 기록 확인하기</Link><button type="button" disabled={p.busy} onClick={p.onCheck}>결제 상태 다시 확인</button><Link href={supportHref('pay', p.reportId)}>결제·열람 문제 문의</Link></div> : <><button className="paygo" type="submit" disabled={p.busy || !p.price}>{p.busy ? <TigerBusy>결제 결과를 확인하고 있습니다…</TigerBusy> : `${won(p.price)} 카드 결제창 열기`}</button><p className="checkout-help">다음 창에서 신용·체크카드 결제를 승인하면 결제가 완료됩니다.</p></>}
      </form>
      <button className="checkout-back" type="button" disabled={p.busy} onClick={close}>무료 결과로 돌아가기</button>
      <Link className="checkout-find" href="/find">이미 구매하셨나요? 구매한 리포트 찾기 →</Link>
    </div>
  </div>, document.body);
}
