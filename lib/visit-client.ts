'use client';
import { classifyControl } from './site-clicks';
import { blogPost, isClick, type Action } from './blog-events';
import { skipTraffic } from './track';
import { channelOf, IDLE, LIFE, parseScreen, parseVisit, validId, type Screen, type Visit } from './visit';

export const VISIT_KEY = 'nv:visit-v1';
export const OPT_OUT = 'nv:visit-off';
// 실제 노출한 화면에 버전을 고정한다. 이전 탭이 남아도 새 버전에 합치지 않는다.
export const HOME_RELEASE = 'v4' as const;
type Stored = Visit & { born: number; last: number };
const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let entered = false;
let current: Screen | undefined;

function allowed() {
  return typeof window !== 'undefined' && !skipTraffic() && !localStorage.getItem(OPT_OUT)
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
  return fetch('/api/visit', {
    method:'POST', body:JSON.stringify({visit,screen:{...screen,release:HOME_RELEASE}}), keepalive:true,
    headers:{'Content-Type':'application/json'}, referrerPolicy:'no-referrer', credentials:'omit',
  });
}

// 첫 화면 전송이 끊겨도 다음 화면을 새 방문자로 바꾸지 않는다. 같은 탭에서 원래 순번만 잠시 재시도한다.
const RETRY_KEY='nv:entry-pending';
type Entry={visit:Visit;screen:Screen;at:number;attempts:number};
let sending:Entry|undefined;
function rememberEntry(entry?:Entry) {
  try {
    if(entry)sessionStorage.setItem(RETRY_KEY,JSON.stringify(entry));
    else sessionStorage.removeItem(RETRY_KEY);
  } catch {}
}
async function sendEntry(entry:Entry){
  if(sending)return;
  try {
    const prior=read(Date.now());
    const age=Date.now()-entry.at;
    if(!allowed() || prior?.session!==entry.visit.session || prior.visitor!==entry.visit.visitor ||
        !(age>=0 && age<60000) || !Number.isInteger(entry.attempts) || entry.attempts<0 || entry.attempts>=3){
      rememberEntry();return;
    }
    sending=entry;
    entry.attempts++;
    rememberEntry(entry);
    try {
      const res=await send(entry.visit,entry.screen);
      if(res.ok){
        const data=await res.json();
        if(data?.ok===true || data?.skipped){rememberEntry();return;}
      } else if(res.status>=400 && res.status<500 && res.status!==429){rememberEntry();return;}
    }catch { /* 일시적인 통신 실패 */ }
    if(entry.attempts<3)setTimeout(()=>void sendEntry(entry),entry.attempts===1?1200:4000);
    else rememberEntry();
  }catch { rememberEntry(); }
  finally { if(sending===entry)sending=undefined; }
}
function resumeEntry(){
  if(sending)return;
  try{
    const value=JSON.parse(sessionStorage.getItem(RETRY_KEY)||'null');
    if(!value)return;
    const visit=parseVisit(value.visit),screen=parseScreen(value.screen);
    if(visit?.seq!==1 || !screen?.first || screen.action || !screen.setGuide || screen.release!==HOME_RELEASE){
      rememberEntry();return;
    }
    void sendEntry({visit,screen,at:value.at,attempts:value.attempts});
  }catch {}
}

// 새로고침과 같은 날의 재방문도 순서에는 남긴다. 일별 조회수의 중복 제거와 독립적이다.
export function recordVisit(screen: Screen) {
  flushClick();
  current = screen;
  try {
    if (!allowed()) return;
    const now = Date.now();
    const prior = read(now);
    let ref=document.referrer;
    // 새 문서를 여는 내부 링크도 동일한 방문이다. 미리보기·별도 연결 도메인도 포함한다.
    try { if(ref && new URL(ref).origin===window.location.origin) ref=''; } catch {}
    const incoming = entered ? 'direct' : channelOf(ref, window.location.search);
    const blog = incoming === 'naver_blog';
    const post = blog ? blogPost(window.location.search,window.location.hash || '') : undefined;
    const via = blog ? channelOf(ref,'') : undefined;
    const newDocument=!entered;
    entered = true;
    // 외부 결제창에서 돌아올 때는 주문을 시작한 방문을 유지한다.
    const returning = new URLSearchParams(window.location.search).has('paid') && !blog;
    const changed = (!returning && incoming !== 'direct' && incoming !== prior?.channel)
      || (blog && post !== prior?.post);
    const resume = prior && now - prior.last < IDLE && !changed ? prior : null;
    const visit: Visit = {
      visitor: prior?.visitor ?? id(), session: resume?.session ?? id(),
      seq: (resume?.seq ?? 0) + 1, channel: resume?.channel ?? incoming,
      post: resume?.post ?? post, via:resume?.via ?? via,
    };
    save({...visit,born:prior?.born ?? now,last:now});
    const page={...screen,release:HOME_RELEASE,first:!prior,milestones:2,setGuide:true} as const;
    if(!prior)void sendEntry({visit,screen:page,at:now,attempts:0});
    else {
      if(!resume)rememberEntry();
      else if(newDocument)resumeEntry();
      void send(visit,page).catch(()=>{});
    }
  } catch { /* 저장소를 사용할 수 없으면 개인별 이동을 추정하지 않는다. */ }
}

// 각 컨트롤의 핸들러가 더 정확한 이벤트를 기록하면 공통 클릭은 생략한다.
let pending: {event:Event;action:Action}|undefined;
function flushClick() {
  const click=pending;
  pending=undefined;
  if (click) writeAction(click.action);
}
export function listenForClicks() {
  function capture(e:Event) {
    try {
      if (!e.isTrusted || !(e.target instanceof Element) || !allowed()) return;
      const control=e.type==='submit' ? (e as SubmitEvent).submitter || e.target :
        e.target.closest('a[href],button,summary,[role="button"],[role="tab"],input[type=submit],input[type=button]');
      if (!control) return;
      // 제출 버튼은 엔터 키 제출과 같은 경로에서 한 번만 센다.
      if(e.type==='click' && (control instanceof HTMLButtonElement || control instanceof HTMLInputElement)
          && control.form && control.type==='submit') return;
      const action=classifyControl(control,window.location.origin);
      if (!action) return;
      flushClick();
      pending={event:e,action};
      // 컴포넌트가 전파를 중단하더라도 기록한다.
      setTimeout(()=>finish(e),0);
    } catch { /* 분석은 실제 클릭 동작에 영향을 주지 않는다. */ }
  }
  function finish(e:Event) { if(pending?.event===e) flushClick(); }
  for (const type of ['click','submit']) {
    window.addEventListener(type,capture,true);
    window.addEventListener(type,finish);
  }
  return ()=>{
    flushClick();
    current=undefined;
    for(const type of ['click','submit']) {
      window.removeEventListener(type,capture,true);
      window.removeEventListener(type,finish);
    }
  };
}
export function recordAction(action:Action, owner?:Pick<Screen,'reading'|'stage'>) {
  if (isClick(action)) pending=undefined;
  else flushClick();
  writeAction(action,owner);
}
function writeAction(action:Action,owner?:Pick<Screen,'reading'|'stage'>) {
  try {
    if (!current || !allowed()) return;
    let now=Date.now(), prior=read(now);
    if(!prior || now-prior.last>=IDLE) {
      recordVisit(current);
      now=Date.now();
      prior=read(now);
    }
    if(!prior) return;
    const visit=parseVisit({...prior,seq:prior.seq+1});
    if (!visit) return;
    save({...visit,born:prior.born,last:now});
    send(visit,{kind:current.kind,...(current.slug==='myeongdang' && {slug:current.slug}),action,...owner}).catch(()=>{});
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

// 책에서 바로 이동한 경우만 익명 풀이 키를 한 탭에서 1회 이어 쓴다.
// 구매 여부와 추가 결제 여부는 서버에서 별개로 검증한다.
const SOLO_SOURCE='nv:solo-source';
export function rememberSoloSource(reading?:string) {
  try {
    sessionStorage.removeItem(SOLO_SOURCE);
    if(allowed() && validId(reading))sessionStorage.setItem(SOLO_SOURCE,JSON.stringify({reading,at:Date.now()}));
  } catch {}
}
export function recordSoloEntry() {
  let reading:string|undefined;
  try {
    const raw=sessionStorage.getItem(SOLO_SOURCE);
    sessionStorage.removeItem(SOLO_SOURCE);
    const from=JSON.parse(raw || 'null');
    const age=Date.now()-from?.at;
    if(age>=0 && age<60000 && validId(from?.reading))reading=from.reading;
  } catch {}
  recordAction('solo_move',reading?{reading}:undefined);
}
