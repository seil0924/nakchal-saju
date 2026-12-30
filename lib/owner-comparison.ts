import 'server-only';
import { fingerprint, stepOf, type Step } from './visit-server';
import { IDLE, type Channel, type Device } from './visit';
import type { Journey, FunnelRow } from './funnel';
import { concernOf, type OwnerConcern } from './owner-concern';
import type { OwnerStage } from './owner-stage';

export type ComparisonOrder = {
  payment_id:string; status:string; amount:number; paid_at:string|null;
  test:boolean; journey:Journey|null;
};
type Release = 'v3'|'v4';
export type OwnerPath = {
  at:number; release:Release; channel:Channel; device:Device|'unknown'; stage:OwnerStage|'unknown';
  free:boolean; preview:boolean; checkout:boolean; approved:boolean;
  directCheckout:boolean; directApproval:boolean;
  concern?:OwnerConcern; milestones?:2; started?:boolean; completed?:boolean;
  clicked?:boolean; submitted?:boolean; card?:boolean;
};

// 방문은 첫 브라우저 세션에 고정하고, 무료 결과부터는 같은 대표 풀이 한 건만 이어 본다.
// 주문은 공개 방문 API가 만들 수 없는 서버 주문 연결과 리포트의 여정이 모두 맞아야 한다.
export function ownerPaths(rows:FunnelRow[],orders:ComparisonOrder[],now:number,end=Infinity) {
  const ledger = new Map(orders.map(p=>[fingerprint(p.payment_id),p]));
  const tests = new Set(orders.flatMap(p=>p.test && p.journey ? [fingerprint(p.journey.id)] : []));
  const sessions = new Map<string,Step[]>();
  for(const r of rows) {
    const s=stepOf(r);
    if(!s || Date.parse(s.at)>now)continue;
    const key=s.visitor+':'+s.session;
    const list=sessions.get(key)??[];
    list.push(s);
    sessions.set(key,list);
  }
  const paths:OwnerPath[]=[];
  let excluded=0, mixed=0;
  const seen = new Set<string>();
  for(const list of sessions.values()){
    list.sort((a,b)=>a.seq-b.seq || Number('order' in a)-Number('order' in b) || Date.parse(a.at)-Date.parse(b.at));
    const first=list[0];
    if (!('screen' in first) || first.seq!==1 || !first.screen.first || !first.screen.release || first.screen.action || seen.has(first.visitor))continue;
    seen.add(first.visitor);
    const release=first.screen.release;
    const at=Date.parse(first.at);
    if(at>=end)continue;
    const until=Math.min(now,at+IDLE);
    const steps=list.filter(s=>Date.parse(s.at)<=until);
    if(list.some(s=>'order' in s ? ledger.get(s.order)?.test : s.screen.reading && tests.has(s.screen.reading))){
      excluded++;continue;
    }
    if(steps.some(s=>'screen' in s && s.screen.release && s.screen.release!==release)){
      mixed++;continue;
    }
    let stage:OwnerPath['stage']='unknown';
    let concern:OwnerConcern|undefined;
    const started=new Set<string>(),completed=new Set<string>();
    let clicked=false,submitted=false,card=false;
    let reading:string|undefined, preview=false, checkout=false, approved=false, directCheckout=false, directApproval=false;
    for(const s of steps){
      if('screen' in s){
        const sc=s.screen;
        if(sc.release!==release || sc.kind!=='home')continue;
        if(!reading && !concern && sc.action?.startsWith('concern_'))concern=concernOf(sc.action.slice(8))?.id;
        if(!reading && sc.action==='stage_starting')stage='starting';
        if(!reading && sc.action==='stage_running')stage='running';
        if(!sc.reading)continue;
        if(!reading && sc.action==='birth_start')started.add(sc.reading);
        if(!reading && sc.action==='birth_complete' && started.has(sc.reading))completed.add(sc.reading);
        if(!reading && sc.action==='free_result'){
          reading=sc.reading;stage=sc.stage??stage;
        }
        if(sc.reading!==reading || (sc.stage && sc.stage!==stage))continue;
        if(!directCheckout && (sc.action==='sample_view'||sc.action==='sample_open'))preview=true;
        if(sc.action==='bridge_click' && !checkout && !directCheckout)clicked=true;
        if((checkout||directCheckout) && sc.action==='order_submit')submitted=true;
        if((checkout||directCheckout) && sc.action==='card_window')card=true;
        if(sc.action==='checkout_open'){
          if(preview)checkout=true;
          else directCheckout=true;
        }
      }else if(reading && (checkout||directCheckout)){
        const p=ledger.get(s.order);
        const j=p?.journey;
        if(!p || p.test || p.status!=='paid' || !(p.amount>0) || !p.paid_at || !j ||
          j.source!=='home' || j.cat!=='daepyo' || fingerprint(j.id)!==reading ||
          'v'+j.edition!==release || j.ownerStage!==stage)continue;
        const paid=Date.parse(p.paid_at);
        if(paid>=at && paid<=until) {
          if(checkout) approved=true;
          else directApproval=true;
        }
      }
    }
    paths.push({at,release,channel:first.channel,device:first.screen.device??'unknown',stage,
      free:!!reading,preview,checkout,approved,directCheckout,directApproval,
      concern,milestones:first.screen.milestones,clicked,submitted,card,
      started:reading?started.has(reading):started.size>0,
      completed:reading?completed.has(reading):completed.size>0});
  }
  return {paths,excluded,mixed};
}

const minute=60000;
const day=1440*minute;
// 실제 운영에서 각 버전이 제공되기 시작한 시각이다. 그 전의 미수집 필드를 추정하지 않는다.
export const MEASURED_FROM = Date.parse('2026-12-30T06:18:54Z');
export const UI_CHANGED = Date.parse('2026-12-30T06:26:05Z');
export type Period = 'release'|'day'|'week';
export function comparisonWindow(now:number, period:Period = 'release') {
  if (period==='release') {
    const duration=Math.max(0,Math.floor(Math.min(UI_CHANGED-MEASURED_FROM,now-UI_CHANGED)/minute)*minute);
    return {start:UI_CHANGED-duration, split:UI_CHANGED, end:UI_CHANGED+duration, duration, period};
  }
  const end=Math.floor((now-IDLE)/minute)*minute;
  const duration=period==='day'?day:7*day;
  return {start:end-2*duration,split:end-duration,end,duration,period};
}

function counts(paths:OwnerPath[]) {
  const count=(test:(p:OwnerPath)=>boolean)=>paths.filter(test).length;
  return {first:paths.length,free:count(p=>p.free),preview:count(p=>p.preview),
    checkout:count(p=>p.checkout),approved:count(p=>p.approved),
    skipped:count(p=>p.directCheckout&&!p.checkout),direct:count(p=>p.directApproval&&!p.approved),
    paid:count(p=>p.approved||p.directApproval),
    lostFree:count(p=>p.free&&!p.checkout&&!p.directCheckout),
    lostPreview:count(p=>p.preview&&!p.checkout&&!p.directCheckout),
    lostOrder:count(p=>(p.checkout||p.directCheckout)&&!p.approved&&!p.directApproval)};
}
export type Counts=ReturnType<typeof counts>;

// 누적 승인율과 주문 전 이탈률은 각각 첫 방문, 무료 결과가 분모다.
// 아직 관찰 기한이 남은 방문의 비율은 양쪽에서 모두 보류한다.
export function comparePaths(all:OwnerPath[],window:ReturnType<typeof comparisonWindow>,now:number) {
  const {start,split,end,period}=window;
  const paths=all.filter(p=>p.at>=start && p.at<end && p.at<=now &&
    (period!=='release' || p.release===(p.at<split?'v3':'v4')));
  const earlier=paths.filter(p=>p.at<split);
  const later=paths.filter(p=>p.at>=split);
  const pending=paths.filter(p=>p.at+IDLE>now).length;
  const groups=new Map<string,{channel:Channel;device:OwnerPath['device'];stage:OwnerPath['stage'];before:OwnerPath[];after:OwnerPath[]}>();
  for(const p of paths){
    const {channel,device,stage}=p;
    const key=[channel,device,stage].join('/');
    if(!groups.has(key))groups.set(key,{channel,device,stage,before:[],after:[]});
    groups.get(key)![p.at<split?'before':'after'].push(p);
  }
  const pairs=Array.from(groups.values(),({channel,device,stage,before,after})=>({
    channel,device,stage,before:counts(before),after:counts(after),
    comparable:device!=='unknown'&&stage!=='unknown'&&before.length>0&&after.length>0,
  })).sort((a,b)=>Number(b.comparable)-Number(a.comparable)||b.after.first-a.after.first||b.before.first-a.before.first);
  return {before:counts(earlier),after:counts(later),pending,pairs};
}
