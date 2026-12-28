'use client';
import { blogPost, type Action } from './blog-events';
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

function stored(store:Storage, now:number):Stored|null {
  let prior;
  try { prior = JSON.parse(store.getItem(VISIT_KEY) || 'null'); } catch { return null; }
  const v = parseVisit(prior);
  if (!v || !Number.isFinite(prior.born) || !Number.isFinite(prior.last) || prior.last > now ||
      prior.born > prior.last || now - prior.born >= LIFE) return null;
  return {...v, born: prior.born, last: prior.last};
}

function read(now:number):Stored|null {
  const browser=stored(localStorage,now);
  if (!browser || typeof sessionStorage==='undefined') return browser;
  // 다른 탭에서 들어온 글의 경로에 현재 탭의 주문이 붙지 않게 한다.
  const tab=stored(sessionStorage,now);
  if (tab?.visitor===browser.visitor && tab.session!==browser.session) return tab;
  return browser;
}
function save(v:Stored) {
  const s=JSON.stringify(v);
  localStorage.setItem(VISIT_KEY,s);
  try { sessionStorage.setItem(VISIT_KEY,s); } catch {}
}
function send(visit:Visit,screen:Screen) {
  void fetch('/api/visit', {
    method:'POST', body:JSON.stringify({visit,screen}), keepalive:true,
    headers:{'Content-Type':'application/json'}, referrerPolicy:'no-referrer', credentials:'omit',
  }).catch(()=>{});
}

// 새로고침과 같은 날의 재방문도 순서에는 남긴다. 일별 조회수의 중복 제거와 독립적이다.
export function recordVisit(screen: Screen) {
  current = screen;
  try {
    if (!allowed()) return;
    const now = Date.now();
    const prior = read(now);
    const incoming = entered ? 'direct' : channelOf(document.referrer, window.location.search);
    const blog = incoming === 'naver_blog';
    const post = blog ? blogPost(window.location.search,window.location.hash || '') : undefined;
    const via = blog ? channelOf(document.referrer,'') : undefined;
    entered = true;
    const changed = (incoming !== 'direct' && incoming !== 'other' && incoming !== prior?.channel)
      || (blog && post !== prior?.post);
    const resume = prior && now - prior.last < IDLE && !changed ? prior : null;
    const visit: Visit = {
      visitor: prior?.visitor ?? id(), session: resume?.session ?? id(),
      seq: (resume?.seq ?? 0) + 1, channel: resume?.channel ?? incoming,
      post: resume?.post ?? post, via:resume?.via ?? via,
    };
    save({...visit,born:prior?.born ?? now,last:now});
    send(visit,screen);
  } catch { /* 저장소를 사용할 수 없으면 개인별 이동을 추정하지 않는다. */ }
}

// 클릭과 자동 노출은 조회수 집계와 분리한다. 블로그 경로에서만 추가 기록한다.
export function recordAction(action:Action) {
  try {
    if (!current || !allowed()) return;
    const now=Date.now(), prior=read(now);
    if (prior?.channel!=='naver_blog' || now-prior.last>=IDLE) return;
    const visit=parseVisit({...prior,seq:prior.seq+1});
    if (!visit) return;
    save({...visit,born:prior.born,last:now});
    send(visit,{kind:current.kind,...(current.slug==='myeongdang' && {slug:current.slug}),action});
  } catch { /* 분석 실패가 화면이나 주문을 막지 않게 한다. */ }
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
    save({...prior, last: Math.max(prior.last, now)});
    return parseVisit(prior) ?? undefined;
  } catch { return; }
}
