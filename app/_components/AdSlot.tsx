'use client';
// 무료 도구 쪽 광고 칸(2026-12-09). 유료 리포트·결제·로그인 화면에는 두지 않는다.
// 칸 높이를 먼저 잡아 두어 광고가 늦게 떠도 글이 밀리지 않게 한다(CLS).
import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, ADSENSE_SLOT_TOOL, adsOn } from '@/lib/ads';

declare global { interface Window { adsbygoogle?: unknown[] } }

export default function AdSlot({ slot = ADSENSE_SLOT_TOOL, label = '광고' }: { slot?: string; label?: string }) {
  const ref = useRef<HTMLModElement>(null);
  const on = adsOn() && /^\d{6,}$/.test(slot);
  useEffect(() => {
    if (!on || !ref.current || ref.current.dataset.adsbygoogleStatus) return;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* 광고 차단기 등 */ }
  }, [on]);
  if (!on) return null;
  return (
    <aside className="adslot" aria-label={label}>
      <small>{label}</small>
      <ins ref={ref} className="adsbygoogle" style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}
