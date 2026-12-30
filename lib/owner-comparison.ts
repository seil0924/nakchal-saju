import 'server-only';
import { fingerprint, stepOf, type Step } from './visit-server';
import { IDLE, type Channel, type Device } from './visit';
import type { Journey, FunnelRow } from './funnel';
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
};

// 방문은 첫 브라우저 세션에 고정하고, 무료 결과부터는 같은 대표 풀이 한 건만 이어 본다.
// 주문은 공개 방문 API가 만들 수 없는 서버 주문 연결과 리포트의 여정이 모두 맞아야 한다.
export function ownerPaths(rows:FunnelRow[],orders:ComparisonOrder[],now:number) {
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
    const until=Math.min(now,at+IDLE);
    const steps=list.filter(s=>Date.parse(s.at)<=until);
    if(list.some(s=>'order' in s ? ledger.get(s.order)?.test : s.screen.reading && tests.has(s.screen.reading))){
      excluded++;continue;
    }
    if(steps.some(s=>'screen' in s && s.screen.release && s.screen.release!==release)){
      mixed++;continue;
    }
    let stage:OwnerPath['stage']='unknown';
    let reading:string|undefined, preview=false, checkout=false, approved=false, directCheckout=false, directApproval=false;
    for(const s of steps){
      if('screen' in s){
        const sc=s.screen;
        if(sc.release!==release || sc.kind!=='home')continue;
        if(!reading && sc.action==='stage_starting')stage='starting';
        if(!reading && sc.action==='stage_running')stage='running';
        if(!sc.reading)continue;
        if(!reading && sc.action==='free_result'){
          reading=sc.reading;stage=sc.stage??stage;
        }
        if(sc.reading!==reading || (sc.stage && sc.stage!==stage))continue;
        if(sc.action==='sample_view'||sc.action==='sample_open')preview=true;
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
      free:!!reading,preview,checkout,approved,directCheckout,directApproval});
  }
  return {paths,excluded,mixed};
}
