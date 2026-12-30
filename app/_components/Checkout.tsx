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
import { purchaseGuide, soloGuide } from '@/lib/purchase-guide';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import {useStrategyQuote,type CheckoutQuote} from './useStrategyQuote';
import { PRICE_SOLO, won } from '@/lib/constants';
import { ownerContents } from '@/lib/owner-topics';
import { concernQuestion, ownerConcerns } from '@/lib/owner-concern';
import { ownerOffer, yearOffer } from '@/lib/offers';
import { MATCHING_PURCHASE, POSSIBLE_PURCHASE, PURCHASE_PENDING } from '@/lib/purchase-client';
import './checkout.css';
import { supportHref } from '@/lib/support';

type Props = {
  journey?: Journey | null; focus?: Focus | null; adviceQuestion?: string;
  admin?: boolean; reportId?: string; reportToken?:string;
  cat?:CatKey; sku?:'baljuPass'; needsGender?:boolean;
  deferred?:boolean; directQuote?:CheckoutQuote; initialGender?:'M'|'F'; onGenderChange?:(gender:'M'|'F')=>void;
  selectedConcern?:string; ownerStage?:Journey['ownerStage'];
  name: string; price: number; details: string[]; subject?: string;
  buyer: BuyerState; setBuyer: (p: Partial<BuyerState>) => void;
  consent: boolean; setConsent: (v: boolean) => void;
  busy: boolean; error: string; recovery: boolean;
  onPay: (differentSubject: boolean, strategyAmount?:number, gender?:'M'|'F') => void; onClose: () => void; onCheck: () => void; onEdit?: () => void;
};

function OrderContents({cat,solo,details,stage,current}:{
  cat?:CatKey; solo:boolean; details:string[]; stage?:Journey['ownerStage']; current?:string;
}){
  const owner=ownerOffer(cat)||cat==='strategy';
  const annual=yearOffer(cat)||cat==='strategy';
  if(!owner&&!annual)return <ul>{details.map(x=><li key={x}>{x}</li>)}</ul>;
  const concerns=ownerConcerns.map(({id})=>concernQuestion(id,stage));
  return <div className="order-contents">
    {owner && <>
      <b>일곱 가지 사업 고민</b>
      <ul>{concerns.map(label=><li key={label}>{label}{label===current?' · 선택한 고민':''}</li>)}</ul>
      <b>대표 사주</b>
      <ul>{ownerContents.slice(0,-1).map(title=><li key={title}>{title}</li>)}</ul>
      <b>10년 재물운과 사업 대운</b>
      <ul>
        <li>내 사주에서 재물을 읽는 법</li>
        <li>올해부터 3년의 사업 과제와 재물운</li>
        <li>이후 7년의 재물운과 사업 흐름을 한 해씩</li>
        <li>대운 전환 전후의 변화</li>
        <li>돈이 움직이는 해와 내게 남는 해의 차이</li>
      </ul>
      <b>사업 사례와 부록</b>
      <ul>
        <li>강점·추가 작업·역할 분담 사례</li>
        <li>견적 계산기</li>
        <li>12개월 사업 수첩과 두 달 비교</li>
        <li>대운과 연도별 사업운, 사주 원국</li>
      </ul>
    </>}
    {annual && <>
      <b>한 해 사업운</b>
      <ul>{CAT_INFO.annual.gives.map(title=><li key={title}>{title}</li>)}<li>양력 2027년 1~12월과 네 분기 비교</li></ul>
    </>}
    {cat==='strategy' && <>
      {!solo && <><b>동업 심층</b><ul>{CAT_INFO.duo.gives.map(title=><li key={title}>{title}</li>)}</ul></>}
      <b>90일 실행안과 자금 계산표</b><ul><li>30·60·90일 뒤의 잔액과 입금 지연 비교</li></ul>
    </>}
  </div>;
}

export default function Checkout(p: Props) {
  const matchingPurchase = p.error === MATCHING_PURCHASE;
  const possiblePurchase = p.error === POSSIBLE_PURCHASE;
  const [differentSubject, setDifferentSubject] = useState(false);
  const pass=p.sku==='baljuPass';
  const solo=p.cat==='strategy' && p.price===PRICE_SOLO;
  const [gender,setGender]=useState<'M'|'F'>(p.needsGender?p.initialGender:undefined);
  const waitingGender=!!p.needsGender&&!gender;
  const requireQuote=!p.deferred&&!!(p.reportId||pass);
  const {quote:estimate,failed,retry,owned}=useStrategyQuote(requireQuote&&!waitingGender,p.recovery||matchingPurchase,{...p,gender});
  const quote=p.deferred?p.directQuote:estimate;
  const hasSet=solo && quote?.price===0 && quote.hasSet===true;
  const recovery = p.recovery || matchingPurchase || owned || hasSet;
  const price=requireQuote&&!recovery?quote?.price:(quote?.price??p.price);
  const hasPrice=price!==undefined&&Number.isSafeInteger(price)&&(price>0||(quote&&price===0));
  const covered=quote?.price===0;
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
  useEffect(()=>{if(!recovery && !waitingGender && price!==undefined && price>0)preloadKcp();},[recovery,waitingGender,price]);
  useEffect(() => { trackFunnel(p.journey, 'checkout_open', p.admin); }, [p.journey?.id, p.admin]);
  const box = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLDivElement>(null);
  const buyerStarted=useRef(false);
  function buyerStart(){
    if(buyerStarted.current)return;
    buyerStarted.current=true;
    trackFunnel(p.journey,'buyer_start',p.admin);
  }
  const [validation, setValidation] = useState<{ id: string; text: string } | null>(null);
  // Approval may dismiss the previous sheet in its parent without calling close().
  // Keep the buyer's contact fields, but never carry consent into a new purchase.
  useLayoutEffect(() => {
    if (p.consent) p.setConsent(false);
    if (p.buyer.agree) p.setBuyer({ agree: false });
  }, [p.name, price,gender]);
  useLayoutEffect(() => {
    setDifferentSubject(false);
  }, [p.reportId, p.name, price, p.subject, possiblePurchase, p.buyer.name, p.buyer.phone]);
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
    if (p.busy || recovery || !hasPrice || waitingGender) return;
    if(p.buyer.name || p.buyer.phone)buyerStart();
    const inputError = buyerInputError(p.buyer.name, p.buyer.phone);
    const error = inputError || (!p.buyer.agree ? '개인정보 수집·이용 동의를 확인해주세요.' : !p.consent ? '결제 및 이용약관 동의를 확인해주세요.' : '');
    if (error) {
      const id = !normName(p.buyer.name) ? 'by-name' : inputError ? 'by-phone' : !p.buyer.agree ? 'by-agree' : 'by-terms';
      trackFunnel(p.journey, inputError ? 'buyer_invalid' : 'consent_missing', p.admin);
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
    trackFunnel(p.journey, 'order_submit', p.admin);
    p.onPay(possiblePurchase && differentSubject,quote?.price,gender);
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
  const key = pass?undefined:p.cat;
  const guide = solo?soloGuide:key?purchaseGuide[key]:null;
  const access = guide
    ? '승인 즉시 풀이가 열립니다. 나중에는 내 사주 보관함에서 다시 볼 수 있어요.'
    : pass
      ? '카드 승인 후 발주처를 선택하면 상세 풀이를 볼 수 있어요.'
      : '카드 승인 후 구매한 서비스에서 확인하세요.';
  const owner=ownerOffer(key);
  const concern=p.selectedConcern ?? p.focus?.question;
  const includes = <OrderContents cat={key} solo={solo} details={p.details} current={concern} stage={p.ownerStage??p.journey?.ownerStage}/>;
  const termError = validation?.id === 'by-terms';
  return createPortal(<div className="checkout-overlay" onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title" aria-describedby="checkout-product"
      ref={box} tabIndex={-1} onKeyDown={handleKey}>
      <div className="checkout-top">
        <h2 id="checkout-title"><TigerGlyph />{recovery ? '결제 내역 확인' : '주문 내용 확인'}</h2>
        <button type="button" aria-label="결제 창 닫기" disabled={p.busy} onClick={() => close()}>×</button>
      </div>
      <div className="checkout-order">
        <div className="easy-order-title" id="checkout-product"><b>{quote?.name??p.name}</b>
          {hasPrice?<strong>{won(price!)}</strong>:waitingGender&&Number.isSafeInteger(p.price)&&p.price>0?<span>기본 금액 <strong>{won(p.price)}</strong></span>:null}
        </div>
        {!recovery && concern && <p className="order-concern"><b>선택하신 고민</b> {concern}</p>}
        {!recovery && guide && <section className="order-includes">
          <h3>이번에 받는 풀이</h3>
          {owner?<ul>
            <li>{concern?'선택한 고민과 나머지 여섯 고민':'일곱 가지 사업 고민'}의 상세 풀이</li>
            <li>첫 3년의 사업 흐름과 이후 7년의 재물운·사업 대운</li>
            <li>12개월 사업 수첩 · 견적 계산기 · PDF 저장</li>
          </ul>:<p><b>구매 후 추가</b> {guide.benefit}</p>}
          {guide.free && <p className="checkout-question"><b>무료 범위</b> {guide.free}</p>}
          <details className="order-scope"><summary>상세 목차와 이용 범위</summary>
            {owner && <p className="checkout-bundle"><b>구매 후 추가</b> {guide.benefit}</p>}
            {p.adviceQuestion && concern!==p.adviceQuestion && <p className="checkout-question"><b>이어서 볼 질문</b> {p.adviceQuestion}</p>}
            {includes}
            {guide.limit && <p className="checkout-limit">{guide.limit}</p>}
          </details>
        </section>}
        {!recovery && !possiblePurchase && quote && <div className="order-credit" aria-live="polite">
          {quote.credit>0 ? <>
            <div>기본 금액 <span>{won(quote.base)}</span></div>
            {quote.parts.map((row,i)=><div key={row.cat+i}>{row.cat==='solo'?'대표 세트 1인':CAT_INFO[row.cat].name}<span>적용 {won(row.amount)}</span></div>)}
            <div>기존 구매 차감 <span>−{won(quote.credit)}</span></div>
            <div><b>최종 결제금액</b><b>{won(quote.price)}</b></div>
            <p>{covered?'차감 한도까지 적용했습니다. 추가 결제와 초과분 환급은 없습니다. ':''}구매 기록을 찾을 때 쓴 성함과 휴대폰 번호를 입력해 주세요.</p>
          </> : <p>이번 주문에서 차감할 구매 기록이 없습니다. 다른 기기에서 샀다면 먼저 <Link href="/find">구매 기록을 찾아</Link> 주세요.</p>}
        </div>}
        {!recovery && p.needsGender && <fieldset className="checkout-gender" disabled={p.busy}>
          <legend>10년 대운을 볼 분의 성별을 선택해 주세요</legend>
          <p>태어난 해의 음양과 성별에 따라 대운을 읽는 방향과 시작 시기가 달라져요. 태어난 시간을 모르면 시작 월은 추정치입니다.</p>
          {(['M','F'] as const).map(g=><label key={g}><input type="radio" name="checkoutGender" value={g} checked={gender===g} onChange={()=>{setGender(g);p.onGenderChange?.(g);setValidation(null);}}/>{g==='M'?'남성':'여성'}</label>)}
        </fieldset>}
        {!recovery && hasPrice && !covered && <p className="easy-order-once">한 번만 결제 · 부가세 포함 · 자동 갱신 없음</p>}
        {p.subject && <div className="order-subject">
          <span>{p.subject}</span>
          {p.onEdit && !recovery && <button type="button" disabled={p.busy} onClick={() => {
            close();
            p.onEdit?.();
          }}>정보 수정</button>}
        </div>}
        {!recovery && hasPrice && <>
          {!guide && includes}
          {pass && <p className="checkout-limit">이미 패스가 있나요? 회원은 구매한 계정으로 로그인하고, 비회원은 <Link href="/find">구매 기록 찾기</Link>에서 확인해 주세요.</p>}
        </>}
      </div>
      {recovery ? <>
        <div className="checkout-notice checkout-recovery" role="alert" tabIndex={-1} ref={notice}>{hasSet?'이미 구매한 대표 세트가 있어요. 추가 결제 없이 다시 열어 주세요.':owned?'이미 구매한 상품입니다. 구매 기록에서 다시 열어 주세요.':p.error || PURCHASE_PENDING}</div>
        <div className="purchase-actions">
          {matchingPurchase || hasSet ? <>
            <Link href="/vault">내 사주 보관함 열기</Link>
            <Link href="/find">구매 기록 찾기</Link>
          </> : <>
            <Link href="/find">구매 기록 확인하기</Link>
            <button type="button" disabled={p.busy} onClick={p.onCheck}>{p.busy ? '결제 상태 확인 중…' : '결제 상태 다시 확인'}</button>
          </>}
          <Link prefetch={false} href={supportHref('pay', p.reportId)}>결제·열람 문제 문의</Link>
        </div>
      </> : waitingGender ? <p className="checkout-gender-note">성별을 선택하면 {p.deferred?'구매자 정보를 입력할 수 있어요.':'기존 구매액을 확인합니다.'}</p> : requireQuote && !quote ? <div role="status" className="checkout-notice">
        {failed?<><p>구매 내역이나 가격을 확인할 수 없어 결제를 잠시 멈췄습니다. 다시 확인해도 안 되면 새로고침해 주세요.</p>
          <button type="button" className="checkout-back" onClick={retry}>금액 다시 확인하기</button></>
          :<TigerBusy>기존 구매액을 확인하고 있습니다…</TigerBusy>}
      </div> : !hasPrice ? <div className="checkout-notice" role="alert">결제 금액을 확인할 수 없습니다. 이전 화면에서 상품을 다시 선택해 주세요.</div> : <form onSubmit={submit}>
        <fieldset disabled={p.busy} aria-labelledby="buyer-title">
          <BuyerFields v={p.buyer} invalid={validation?.id ?? ''} message={validation?.text ?? ''}
            set={v => { if(v.name || v.phone)buyerStart(); setValidation(null); p.setBuyer(v); }} />
          <label className="consent">
            <input type="checkbox" id="by-terms" aria-required="true" aria-invalid={termError}
              aria-describedby={termError ? 'checkout-error buyer-refund' : 'buyer-refund'} checked={p.consent}
              onChange={e => { setValidation(null); p.setConsent(e.target.checked); }} />
            <span><b>[필수]</b> 결제 및 <Link href="/terms" className="legal-link" target="_blank" rel="noopener noreferrer">이용약관</Link>·<Link href="/privacy" className="legal-link" target="_blank" rel="noopener noreferrer">개인정보처리방침</Link> 동의</span>
          </label>
          {termError && <div id="checkout-error" className="errbox" role="alert">{validation.text}</div>}
          <p className="checkout-policy" id="buyer-refund">열람 후 청약철회 제한 · <Link href="/refund" className="legal-link" target="_blank" rel="noopener noreferrer">환불 안내</Link></p>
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
          <div className="order-total">{p.deferred&&!quote?'차감 전 결제금액':'최종 결제금액'} <strong>{won(price!)}</strong></div>
          <p className="checkout-help" id="checkout-help">
            {p.deferred&&!quote?<><b>구매 기록 확인 후 카드 결제창을 엽니다.</b>차감액이 있으면 변경된 금액을 다시 확인합니다. 카드 승인 전에는 결제되지 않아요.</>:covered?<><b>추가 결제 없음</b>카드 정보를 입력하지 않고 바로 열립니다.</>:<>다음 화면에서 카드를 승인해야 결제됩니다.</>}
          </p>
          <button className="paygo" type="submit" aria-describedby="checkout-help checkout-access" disabled={p.busy}>
            {p.busy ? <TigerBusy>{covered?'풀이를 열고 있습니다…':'결제 처리 중입니다…'}</TigerBusy> : covered?(pass?'0원 · 발주처 전체권 열기':'0원 · 풀이 열기'): `${won(price!)} 카드 결제창 열기`}
          </button>

        </div>}
        <p className="checkout-access" id="checkout-access">{covered?(pass?'발주처 목록에서 한 곳씩 열 수 있어요.':'내 사주 보관함에서 다시 볼 수 있어요.'):access}</p>
      </form>}
      <button className="checkout-back" type="button" disabled={p.busy} onClick={() => close()}>
        {recovery || !guide ? '이전 화면으로 돌아가기' : '무료 풀이로 돌아가기'}
      </button>
      {!recovery && !possiblePurchase && !p.busy && (!quote || !!quote.credit) && <Link className="checkout-find" href="/find">{guide?'이미 구매했다면 결제한 사주 다시 찾기':'이미 구매했다면 구매 기록 찾기'}</Link>}
    </div>
  </div>, document.body);
}
