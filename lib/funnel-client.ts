'use client';
import { cleanJourney, encodeEvent, type Journey, type FunnelEvent } from './funnel';
import { SKIP_KEY } from './track';
import { gaEvent } from './ga';
const sent = new Set<string>();
export function newJourney(source: Journey['source'], cat: string, ownerStage?:Journey['ownerStage']): Journey | null {
  if (typeof window === 'undefined' || !['daepyo', 'sajeong'].includes(cat)) return null;
  return { id: crypto.randomUUID().replace(/-/g, ''), source, cat, ...(cat==='daepyo' && ownerStage && {ownerStage}) };
}
export function trackFunnel(j: Journey | null | undefined, event: FunnelEvent, admin = false) {
  if (!j || admin || typeof window === 'undefined' || !cleanJourney(j)) return;
  const key = encodeEvent(j, event);
  try { if (localStorage.getItem(SKIP_KEY) || sessionStorage.getItem('nf:' + key)) return; } catch { /* 메모리 중복 방지 유지 */ }
  if (sent.has(key)) return;
  sent.add(key);
  gaEvent('funnel_' + event, { source: j.source, cat: j.cat });
  void fetch('/api/funnel', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ journey: j, event }), keepalive: true }).then(r => {
      if (!r.ok) { sent.delete(key); return; }
      try { sessionStorage.setItem('nf:' + key, '1'); } catch { /* optional */ }
    }).catch(() => sent.delete(key));
}
