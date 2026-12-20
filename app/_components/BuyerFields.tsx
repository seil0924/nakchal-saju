'use client';
// 결제 창의 구매자 칸 — 성함·휴대폰 번호·개인정보 수집 동의(2026-10-23, 로그인 대신).
// 이 번호로 다른 기기에서 '결제한 사주 다시 찾기'를 하고, 발주처 패스도 이 번호에 붙는다.
// 인증 문자는 보내지 않는다(1건 결제 앞 인증은 카드사 심사에서 걸린다). 번호만 받는다.
import Link from 'next/link';

export type BuyerState = { name: string; phone: string; agree: boolean };

export default function BuyerFields({ v, set, invalid, message }: { invalid:string; message:string; v: BuyerState; set: (p: Partial<BuyerState>) => void }) {
  const field = (id: string, hint: string) => ({
    id, 'aria-required': true, 'aria-invalid': id === invalid,
    'aria-describedby': id === invalid ? 'checkout-error ' + hint : hint,
  });
  // 모바일 키보드의 다음/완료 키로 동의를 건너뛰거나 결제창을 열지 않는다.
  const advance = (next: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const target = document.getElementById(next);
    target?.focus();
    target?.scrollIntoView({ block: 'nearest' });
  };
  const warning = <div id="checkout-error" className="errbox" role="alert">{message}</div>;
  return (
    <>
      <div className="buyer">
        <h3 id="buyer-title">구매자 정보</h3>
        <p className="buyer-why" id="buyer-why">다른 기기에서도 이 성함과 번호로 구매한 사주를 다시 찾을 수 있어요.</p>
        <div className="buyer-row">
          <label htmlFor="by-name">구매자 성함</label>
          <input {...field('by-name', 'buyer-why')} value={v.name} onChange={e => set({ name: e.target.value })}
            maxLength={20} autoComplete="name" enterKeyHint="next" onKeyDown={advance('by-phone')} placeholder="예) 홍길동" />
        </div>
        {invalid === 'by-name' && warning}
        <div className="buyer-row">
          <label htmlFor="by-phone">휴대폰 번호</label>
          <input {...field('by-phone', 'buyer-why')} value={v.phone} onChange={e => set({ phone: e.target.value })}
            type="tel" maxLength={24} inputMode="tel" autoComplete="tel" enterKeyHint="next" onKeyDown={advance('by-agree')} placeholder="예) 010-0000-0000" />
        </div>
        {invalid === 'by-phone' && warning}
      </div>
      <h3>두 항목 모두 확인해 주세요</h3>
      <label className="consent">
        <input {...field('by-agree', 'buyer-privacy')} type="checkbox" checked={v.agree} onChange={e => set({ agree: e.target.checked })} />
        <span><b>[필수]</b> 개인정보 수집·이용에 동의합니다.</span>
      </label>
      {invalid === 'by-agree' && warning}
      <p className="checkout-policy" id="buyer-privacy">항목: 성함, 휴대폰 번호 · 목적: 결제 확인, 결제한 사주 다시 찾기, 문의 응대 · 보관: 거래기록과 함께 5년(전자상거래법) 뒤 파기. <Link href="/privacy" className="legal-link" target="_blank" rel="noopener noreferrer">처리방침</Link></p>
    </>
  );
}
