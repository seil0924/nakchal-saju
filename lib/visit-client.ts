'use client';
import { SKIP_KEY } from './track';
import { channelOf, IDLE, LIFE, parseVisit, type Screen, type Visit } from './visit';

export const VISIT_KEY = 'nv:visit-v1';
export const OPT_OUT = 'nv:visit-off';
type Stored = Visit & { born: number; last: number };
const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let entered = false;
let current: Screen | undefined;

function allowed() {
  return typeof window !== 'undefined' && !localStorage.getItem(SKIP_KEY) && !localStorage.getItem(OPT_OUT)
    && navigator.doNotTrack !== '1' && !(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl;
}

function read(now: number): Stored | null {
  let prior;
  try { prior = JSON.parse(localStorage.getItem(VISIT_KEY) || 'null'); } catch { return null; }
  const v = parseVisit(prior);
  if (!v || !Number.isFinite(prior.born) || !Number.isFinite(prior.last) || prior.last > now ||
      prior.born > prior.last || now - prior.born >= LIFE) return null;
  return {...v, born: prior.born, last: prior.last};
}

// 새로고침과 같은 날의 재방문도 순서에는 남긴다. 일별 조회수의 중복 제거와 독립적이다.
export function recordVisit(screen: Screen) {
  current = screen;
  try {
    if (!allowed()) return;
    const now = Date.now();
    const prior = read(now);
    const incoming = entered ? 'direct' : channelOf(document.referrer, window.location.search);
    entered = true;
    const changed = incoming !== 'direct' && incoming !== 'other' && incoming !== prior?.channel;
    const resume = prior && now - prior.last < IDLE && !changed ? prior : null;
    const visit: Visit = {
      visitor: prior?.visitor ?? id(), session: resume?.session ?? id(),
      seq: (resume?.seq ?? 0) + 1, channel: resume?.channel ?? incoming,
    };
    localStorage.setItem(VISIT_KEY, JSON.stringify({...visit, born: prior?.born ?? now, last: now}));
    void fetch('/api/visit', {
      method: 'POST', body: JSON.stringify({visit, screen}), keepalive: true,
      headers: {'Content-Type':'application/json'}, referrerPolicy:'no-referrer', credentials:'omit',
    }).catch(() => {});
  } catch { /* 저장소를 사용할 수 없으면 개인별 이동을 추정하지 않는다. */ }
}

export function orderVisit(): Visit | undefined {
  try {
    if (!allowed()) return;
    const now = Date.now();
    let prior = read(now);
    if ((!prior || now - prior.last >= IDLE) && current) {
      recordVisit(current);
      prior = read(Date.now());
    }
    if (!prior || now - prior.last >= IDLE) return;
    localStorage.setItem(VISIT_KEY, JSON.stringify({...prior, last: Math.max(prior.last, now)}));
    return parseVisit(prior) ?? undefined;
  } catch { return; }
}
