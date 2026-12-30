// lib/track.ts — 익명 조회 기록(클라이언트 측).
// 같은 기기에서 같은 화면을 하루에 여러 번 봐도 1회만 센다.
// 새로고침·뒤로가기로 숫자가 부풀면 나중에 그 숫자를 쓸 수 없기 때문이다.
'use client';
import { srcOf } from '@/lib/track-src';
import { kstYmd } from '@/lib/kst';
import type { Kind } from '@/lib/view-routes';
export type { Kind } from '@/lib/view-routes';

// 유입원은 **방문의 첫 화면에서 한 번만** 정하고 세션 내내 그것을 쓴다.
// 두 번째 화면부터는 referrer 가 우리 도메인이라 매번 재계산하면 전부 'direct' 가 된다
// — 네이버에서 온 사람이 두 장을 보면 한 장은 네이버, 한 장은 직접 방문으로 찍힌다.
const SRC_KEY = 'nv:src';
export function visitSrc(): string {
  try {
    const kept = sessionStorage.getItem(SRC_KEY);
    if (kept) return kept;
    const s = srcOf(document.referrer || '', window.location.search || '');
    sessionStorage.setItem(SRC_KEY, s);
    return s;
  } catch {
    return 'other';   // 사생활 보호 모드 등 저장소가 막힌 경우
  }
}

// 운영자 기기는 세지 않는다. 관리자 화면을 한 번 열면 이 기기에 표시가 남는다(lib/track SKIP_KEY).
// 운영자와 점검 로봇이 하루에 여러 상품을 눌러 보는 것이 손님 조회수에 섞여 있었다(2026-10-23).
export const SKIP_KEY = 'nv:skip';
let operator = false;
// QA 링크는 같은 탭의 후속 화면에서도 실제 방문·전환에서 제외한다.
let qaTab = false;
export function skipTraffic() {
  if (operator || qaTab) return true;
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location?.search);
    if (q.get('qa') === '1' || q.get('test') === '1' || /^(qa|test|internal)$/i.test(q.get('utm_source')?.trim() || '')) {
      qaTab = true;
      sessionStorage.setItem('nv:qa', '1');
    }
  } catch {}
  if (qaTab) return true;
  try { if (sessionStorage.getItem('nv:qa')) return true; } catch {}
  try { return !!localStorage.getItem(SKIP_KEY); } catch { return false; }
}
export function markOperatorDevice() {
  operator = true;
  try { localStorage.setItem(SKIP_KEY, '1'); } catch { /* 현재 탭에서는 계속 제외 */ }
}

const pending = new Set<string>();
const confirmed = new Set<string>();
export async function track(kind: Kind, slug?: string) {
  if (typeof window === 'undefined' || skipTraffic()) return;
  const key = `nv:${kind}:${slug || '-'}:${kstYmd().replace(/-/g, '')}`;
  if (pending.has(key) || confirmed.has(key)) return;
  try {
    if (localStorage.getItem(SKIP_KEY) || localStorage.getItem(key)) return;
  } catch { /* 저장소가 막혀도 현재 탭에서는 중복을 막는다. */ }

  pending.add(key);
  try {
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, slug, src: visitSrc() }),
      keepalive: true, credentials:'omit', referrerPolicy:'no-referrer',
    });
    if (!res.ok) return;
    const result = await res.json();
    if (result?.ok !== true || result.skipped) return;
    confirmed.add(key);
    localStorage.setItem(key, '1');
  } catch {
    // 결과가 불확실하면 즉시 재전송하지 않고 다음 방문 때 다시 시도한다.
  } finally {
    pending.delete(key);
  }
}
