'use client';
import { TigerBusy } from '@/app/_components/TigerMotion';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { setTok, getTok } from '@/lib/rtok';
import { receiptProduct } from '@/lib/product-access';
import { listVault, recordReport } from '@/lib/vault';
import { buyerInputError } from '@/lib/buyer-input';
import { requestJSON } from '@/lib/purchase-client';
import '@/app/_components/checkout.css';

type Found = { reports: { id: string; item: string; paidAt: string | null; token?: string }[]; pass: boolean; passAction?: 'login' | 'review'; top1?: boolean; top1Count?: number; top1Login?: boolean };
const day = (iso: string | null) => (iso ? new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso)) : '');

export default function FindClient() {
  const sending = useRef(false);
  const results = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [stored, setStored] = useState(false);
  const [found, setFound] = useState<Found | null>(null);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    const inputError = buyerInputError(name, phone);
    if (inputError) { setErr(inputError); return; }
    sending.current = true; setErr(''); setFound(null); setBusy(true);
    try {
      const { ok, data: j } = await requestJSON('/api/report/find', { name, phone });
      if (!ok) { setErr(j?.message || '구매 기록을 불러오지 못했습니다. 연결을 확인하고 다시 찾아주세요.'); return; }
      // 토큰 칸이 없는 리포트는 주소가 열쇠다. 이 브라우저에도 남겨 다음에 바로 열리게.
      for (const x of j.reports as Found['reports']) {
        setTok(x.id, x.token || x.id);
        recordReport({ ...receiptProduct(x.item), id: x.id, label: x.item, when: x.paidAt ? new Date(x.paidAt).getTime() : Date.now(), unlocked: true });
      }
      const ids = new Set(listVault().map(r => r.id));
      setStored(j.reports.every((r: Found["reports"][number]) => ids.has(r.id) && getTok(r.id)===(r.token||r.id)));
      setFound(j); requestAnimationFrame(() => { results.current?.focus(); results.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    } catch { setErr('구매 기록에 연결하지 못했습니다. 다시 결제하지 말고 잠시 후 조회해 주세요.'); }
    finally { setBusy(false); sending.current = false; }
  }

  return (
    <>
      <form className="card fd-form" onSubmit={go}>
        <p className="checkout-help">결제할 때 쓰신 정보로 구매 기록을 찾습니다.</p><label htmlFor="fd-name">결제할 때 입력한 성함</label>
        <input id="fd-name" disabled={busy} value={name} onChange={e => { setName(e.target.value); setFound(null); setErr(''); }} maxLength={20} autoComplete="name" placeholder="결제 때 넣은 성함" required />
        <label htmlFor="fd-phone">휴대폰 번호</label>
        <input id="fd-phone" disabled={busy} value={phone} onChange={e => { setPhone(e.target.value); setFound(null); setErr(''); }} type="tel" maxLength={24} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" required />
        {err && <div className="errbox" role="alert">{err}</div>}
        <button type="submit" className="ct-go" disabled={busy}>{busy ? <TigerBusy>찾는 중</TigerBusy> : '결제한 사주 다시 찾기'}</button>
        <p className="ct-note">성함과 번호가 모두 맞아야 합니다. 조회는 한 시간에 10번까지 가능하며 추가 결제는 없습니다.</p>
      </form>

      {found && (
        <div className="card fd-res" aria-live="polite" ref={results} tabIndex={-1}>
          {found.reports.length === 0 && !found.pass && !found.passAction && !found.top1 && !found.top1Login ? (
            <><h2>일치하는 구매 기록을 찾지 못했습니다</h2><p>풀이 대상의 성함이 아니라 결제할 때 입력한 구매자 성함과 번호인지 확인해주세요. 결제 직후라면 잠시 후 다시 찾아주세요.</p><p>카드 승인 내역은 있는데 계속 보이지 않으면 <Link href="/contact">결제 내역 문의하기</Link>를 이용해주세요. 다시 결제할 필요는 없습니다.</p></>
          ) : (
            <>
              <h2>구매 기록을 찾았습니다</h2>
              {found.passAction==='login' && <p className="fd-pass">발주처 프리미엄 패스는 구매한 계정으로 로그인해야 열립니다. 다시 결제할 필요는 없어요. <Link href="/login?next=%2Fbalju">구매 계정으로 로그인하기 →</Link></p>}
              {found.passAction==='review' && <p className="fd-pass">발주처 패스 구매 기록은 있지만 현재 이용 권한을 확인하지 못했습니다. 다시 결제하지 말고 <Link href="/contact">결제 내역을 문의해 주세요.</Link></p>}
              {found.top1Login && <p className="fd-pass">개운 명당 1위 열람권은 구매한 계정으로 로그인해야 열립니다. 다시 결제할 필요는 없어요. <Link href="/login?next=%2Fmyeongdang">구매 계정으로 로그인하기 →</Link></p>}
              {found.top1 && <p className="fd-pass">개운 명당 1위 열람권 {found.top1Count||1}건을 찾았습니다. 구매할 때 넣은 생년월일로 조회하면 열립니다. <Link href="/myeongdang">내 명당 1위 보러 가기 →</Link></p>}
              {found.pass && <p className="fd-pass">발주처 프리미엄 패스를 찾았습니다. <Link href="/balju">발주처 상세 보러 가기 →</Link></p>}
              {found.reports.length > 0 && <>
              <p>아래 항목을 누르면 열립니다. {stored ? '찾은 사주는 이 기기의 보관함에도 남습니다.' : '이 기기에는 기록을 저장하지 못했습니다. 다음에도 여기에서 다시 찾을 수 있어요.'}</p>
              <ul className="fd-list">
                {found.reports.map(x => (
                  <li key={x.id}><a href={'/report/'+encodeURIComponent(x.id)+(getTok(x.id)===(x.token||x.id)?'':'?t='+encodeURIComponent(x.token||x.id))}><b>{x.item}</b><span>{day(x.paidAt)} 구매 · 리포트 다시 보기 ›</span></a></li>
                ))}
              </ul>{stored && <Link href="/vault">내 사주 보관함으로 →</Link>}
              </>}
            </>
          )}
        </div>
      )}
    </>
  );
}
