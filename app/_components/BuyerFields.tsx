'use client';
// 결제 창의 구매자 칸 — 성함·휴대폰 번호·개인정보 수집 동의(2026-10-23, 로그인 대신).
// 이 번호로 다른 기기에서 '결제한 사주 다시 찾기'를 하고, 발주처 패스도 이 번호에 붙는다.
// 인증 문자는 보내지 않는다(1건 결제 앞 인증은 카드사 심사에서 걸린다). 번호만 받는다.
import Link from 'next/link';

export type BuyerState = { name: string; phone: string; agree: boolean };

export default function BuyerFields({ v, set, invalid, message }: { invalid:string; message:string; v: BuyerState; set: (p: Partial<BuyerState>) => void }) {
  const field = (id:string) => ({
    id, 'aria-required':true, 'aria-invalid':id===invalid,
    'aria-describedby':id===invalid?'checkout-error':undefined,
  });
  const warning = <div id="checkout-error" className="errbox" role="alert">{message}</div>;
  return (
    <div className="buyer">
      <div className="buyer-row">
        <label htmlFor="by-name">구매자 성함</label>
        <input {...field('by-name')} value={v.name} onChange={e => set({ name: e.target.value })} maxLength={20} autoComplete="name" enterKeyHint="next" onKeyDown={e=>{
          if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();document.getElementById('by-phone')?.focus();}
        }} placeholder="홍길동" />
      </div>
      {invalid==='by-name' && warning}
      <div className="buyer-row">
        <label htmlFor="by-phone">휴대폰 번호</label>
        <input {...field('by-phone')} value={v.phone} onChange={e => set({ phone: e.target.value })} type="tel" maxLength={24} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" />
      </div>
      {invalid==='by-phone' && warning}
      <p className="buyer-why">구매한 사주를 다시 찾을 때 이 이름과 번호를 사용합니다.</p>
      <label className="consent">
        <input {...field('by-agree')} type="checkbox"  checked={v.agree} onChange={e => set({ agree: e.target.checked })} />
        <span>[필수] 개인정보 수집·이용에 동의합니다. 항목: 성함, 휴대폰 번호 · 목적: 결제 확인, 결제한 사주 다시 찾기, 문의 응대 · 보관: 거래기록과 함께 5년(전자상거래법) 뒤 파기. <Link href="/privacy" className="legal-link" target="_blank" rel="noopener noreferrer">처리방침</Link></span>
      </label>
      {invalid==='by-agree' && warning}
    </div>
  );
}
