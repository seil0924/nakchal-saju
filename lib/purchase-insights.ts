import 'server-only';
import {PRICE_ANNUAL,PRICE_OWNER,PRICE_SOLO} from './constants';
import {MEASURED_FROM,UI_CHANGED} from './owner-comparison';
import {CHANNEL,IDLE} from './visit';
import {fingerprint,type Step} from './visit-server';
import {decodeEvent,type FunnelRow} from './funnel';
import type {visitIndex,RepeatOrder} from './repeat-metrics';

type Index=ReturnType<typeof visitIndex>;
type Session=NonNullable<ReturnType<Index['sessions']['get']>>;
export type Segment={channel?:string;device?:string};
type Sale={order:RepeatOrder;at:number;session?:Session};
function inSegment(filter:Segment){
  const ch=Object.prototype.hasOwnProperty.call({...CHANNEL,unknown:''},filter.channel??'')?filter.channel:null;
  const dev=['desktop','mobile','tablet','unknown'].includes(filter.device??'')?filter.device:null;
  return (s?:Session)=>(!ch||ch===(s?.channel??'unknown')) && (!dev||dev===(s?.entry?.device??'unknown'));
}
const time=(s:Step)=>Date.parse(s.at);
const entry=(s:Session)=>s.steps.find(step=>step.seq===1 && 'screen' in step && !step.screen.action);

// 두 기록의 집계 단위가 다르다. 여러 풀이를 연 한 방문을 여러 신규 고객으로 추정하지 않는다.
function reconcileVisits(index:Index,events:FunnelRow[],since:number,now:number){
  const start=Math.max(MEASURED_FROM,since);
  const visitors=new Set<string>(),first=new Set<string>(),free=new Set<string>();
  const linked=new Set<string>(),newFree=new Set<string>(),other=new Set<string>();
  const owners=new Map<string,string>();
  const visits:{at:number;fresh:boolean}[]=[];
  const times=new Map<string,number>();
  const excluded=new Set(index.testReadings);
  let sessions=0,unmarked=0,missing=0,returning=0,freeSessions=0,firstAt=Infinity;
  for(const s of index.sessions.values()){
    if(s.test){
      for(const r of s.steps)if('screen' in r && r.screen.reading)excluded.add(r.screen.reading);
      continue;
    }
    const screens=s.steps.filter(r=>'screen' in r && time(r)>=start);
    if(!screens.length)continue;
    sessions++;
    visitors.add(s.visitor);
    const landing=entry(s);
    const fresh=!!(landing && time(landing)>=start && s.entry?.first && s.entry.release);
    if(fresh){
      first.add(s.visitor);
      firstAt=Math.min(firstAt,time(landing!));
    }else if(!landing)missing++;
    else if(!s.entry?.release)unmarked++;
    else returning++;
    visits.push({at:screens.reduce((at,r)=>Math.min(at,time(r)),Infinity),fresh});
    let completed=false;
    for(const step of screens){
      if(!('screen' in step) || step.screen.action!=='free_result')continue;
      completed=true;
      if(!step.screen.reading)continue;
      linked.add(step.screen.reading);
      owners.set(step.screen.reading,s.visitor);
      if(fresh)newFree.add(step.screen.reading);
    }
    if(completed)freeSessions++;
  }
  for(const row of events){
    const at=Date.parse(row.created_at);
    if(!(at>=start && at<=now))continue;
    const event=decodeEvent(row.slug);
    if(event?.event!=='free_result' || event.journey.cat!=='daepyo')continue;
    const key=fingerprint(event.journey.id);
    if(excluded.has(key))continue;
    if(event.journey.source==='home'){
      free.add(key);
      times.set(key,Math.min(times.get(key)??Infinity,at));
    }else other.add(key);
  }
  const matched=[...free].filter(key=>linked.has(key));
  return {start,visitors:visitors.size,sessions,first:first.size,firstAt:Number.isFinite(firstAt)?firstAt:null,
    priorSessions:visits.filter(v=>!v.fresh && v.at<firstAt).length,
    priorFree:[...times.values()].filter(at=>at<firstAt).length,
    matchedVisitors:new Set(matched.map(key=>owners.get(key))).size,
    returning,missing,unmarked,freeSessions,free:free.size,other:other.size,matched:matched.length,
    onFirst:matched.filter(key=>newFree.has(key)).length,
    visitOnly:[...linked].filter(key=>!free.has(key)).length};
}

function salesIndex(orders:RepeatOrder[],index:Index,since:number,now:number){
  const ledger={approved:0,test:0,zero:0,refunded:0,cancelled:0,failed:0,pending:0,duplicates:0,unlinked:0};
  const sales:Sale[]=[];
  const seen=new Set<string>();
  for(const order of orders){
    const at=Date.parse(order.paid_at??''),created=Date.parse(order.created_at);
    const when=Number.isFinite(at)?at:created;
    if(!order.payment_id || !(when<=now))continue;
    const recent=when>=since;
    if(seen.has(order.payment_id)){if(recent)ledger.duplicates++;continue;}
    seen.add(order.payment_id);
    if(order.test){if(recent)ledger.test++;continue;}
    if(order.status!=='paid' || !Number.isFinite(at)){
      if(!recent)continue;
      if(order.status==='refunded'||(order.status==='cancelled'&&order.paid_at))ledger.refunded++;
      else if(order.status==='cancelled'||order.status==='canceled')ledger.cancelled++;
      else if(order.status==='failed')ledger.failed++;
      else ledger.pending++;
      continue;
    }
    if(!Number.isSafeInteger(order.amount)||order.amount<0)continue;
    if(!order.amount){if(recent)ledger.zero++;continue;}
    if(recent)ledger.approved++;
    if(!order.product)continue;
    const link=index.linked.get(fingerprint(order.payment_id));
    const session=link?.test?undefined:link;
    if(recent && !session)ledger.unlinked++;
    sales.push({order,at,session});
  }
  return {ledger,sales:sales.sort((a,b)=>a.at-b.at)};
}

// 차액은 같은 고객의 실제 유상 승인 순서로 판별한다. 이동 이벤트 누락 여부와 독립적이다.
function buyersOf(sales:Sale[],since:number,matches:ReturnType<typeof inSegment>){
  const first=new Map<string,Sale>(),buyers=new Set<string>(),initial=new Set<string>(),direct=new Set<string>();
  const readers=new Map<string,{at:number;buyer:string}|null>();
  const owners=new Map<string,number>(),annual=new Map<string,number>();
  const plus5=new Set<string>(),plus3=new Set<string>();
  let revenue=0;
  for(const sale of sales){
    const {order:o,at,session}=sale;
    const id=o.customer;
    if(!id)continue;
    if(!first.has(id))first.set(id,sale);
    if(at<since)continue;
    if(o.product==='solo'){
      if(o.amount===PRICE_SOLO-PRICE_OWNER && at>(owners.get(id)??Infinity))plus5.add(id);
      if(o.amount===PRICE_SOLO-PRICE_ANNUAL && at>(annual.get(id)??Infinity))plus3.add(id);
    }
    if(!matches(session))continue;
    buyers.add(id);
    revenue+=o.amount;
    if(first.get(id)===sale){
      initial.add(id);
      if(o.product==='solo' && o.amount===PRICE_SOLO)direct.add(id);
    } else if(first.get(id)?.at===at && o.product!=='solo')direct.delete(id);
    if(o.product==='daepyo' && o.amount===PRICE_OWNER && !owners.has(id))owners.set(id,at);
    if(o.product==='annual' && o.amount===PRICE_ANNUAL && !annual.has(id))annual.set(id,at);
    if(o.reading){
      const key=fingerprint(o.reading),prior=readers.get(key);
      if(prior===undefined)readers.set(key,{buyer:id,at});
      else if(prior?.buyer!==id)readers.set(key,null);
    }
  }
  const summary={buyers:buyers.size,revenue,initial:initial.size,direct:direct.size,
    owners:owners.size,annual:annual.size,plus5:plus5.size,plus3:plus3.size};
  return {summary,first,readers};
}

// 홈에 노출된 같은 풀이의 뒤이은 클릭과, 결제 후 같은 책에서 연 작성창만 잇는다.
function actionsOf(index:Index,since:number,matches:ReturnType<typeof inSegment>,readers:ReturnType<typeof buyersOf>['readers']){
  const views=new Set<string>(),clicks=new Set<string>();
  const opens=new Set<string>(),done=new Set<string>(),eligible=new Set<string>();
  for(const r of readers.values())if(r)eligible.add(r.buyer);
  for(const s of index.sessions.values()){
    if(s.test)continue;
    const exposed=new Set<string>(),opened=new Set<string>();
    for(const step of s.steps){
      if(!('screen' in step) || !step.screen.reading || time(step)<since)continue;
      const {reading,kind,action}=step.screen;
      if(kind==='home' && matches(s)){
        if(action==='set_offer_view'){exposed.add(reading);views.add(reading);}
        if(action==='set_offer_click' && exposed.has(reading))clicks.add(reading);
      }
      const reader=readers.get(reading);
      if(!reader || time(step)<reader.at)continue;
      if(action==='review_open'){opens.add(reader.buyer);opened.add(reading);}
      if(action==='review_done' && opened.has(reading))done.add(reader.buyer);
    }
  }
  return {views:views.size,clicks:clicks.size,opens:opens.size,done:done.size,eligible:eligible.size};
}

const empty=()=>({visitors:0,first:0,sets:0,revenue:0});
function comparison(index:Index,sales:Sale[],first:Map<string,Sale>,since:number,now:number,matches:ReturnType<typeof inSegment>){
  // 화면에 실제로 기록된 첫 새 버전을 경계로 쓴다. 노출·클릭 여부로 방문을 선별하지 않는다.
  const start=Math.max(UI_CHANGED,since);
  let split=Infinity;
  const orders=new Map<Session,Sale[]>();
  for(const sale of sales){
    if(!sale.session || sale.at<start)continue;
    const list=orders.get(sale.session)??[];
    list.push(sale);
    orders.set(sale.session,list);
  }
  for(const s of index.sessions.values()){
    if(s.test)continue;
    for(const step of s.steps)if('screen' in step && step.screen.setGuide)split=Math.min(split,time(step));
  }
  const before=empty(),after=empty();
  if(!Number.isFinite(split))return {before,after,split:null,duration:0};
  const duration=Math.max(0,Math.min(split-start,now-IDLE-split));
  const counted=new Set<string>();
  for(const s of index.sessions.values()){
    if(s.test || !s.entry?.first || s.entry.release!=='v4' || !matches(s) || counted.has(s.visitor))continue;
    const landing=entry(s);
    if(!landing)continue;
    const at=time(landing);
    if(at<split-duration || at>=split+duration)continue;
    const later=at>=split,until=at+IDLE;
    if(s.steps.some(r=>'screen' in r && !r.screen.action && time(r)<=until &&
      (r.screen.release!=='v4'||!!r.screen.setGuide!==later)))continue;
    counted.add(s.visitor);
    const group=later?after:before;
    group.visitors++;
    const linked=(orders.get(s)??[]).filter(p=>p.at>=at && p.at<=until);
    if(linked.some(p=>p.order.customer && first.get(p.order.customer)===p))group.first++;
    if(linked.some(p=>p.order.product==='solo'))group.sets++;
    for(const p of linked)group.revenue+=p.order.amount;
  }
  return {before,after,split,duration};
}

export function purchaseInsights(index:Index,orders:RepeatOrder[],free:FunnelRow[]|null,since:number,now:number,filter:Segment={}){
  for(const s of index.sessions.values())s.steps.sort((a,b)=>a.seq-b.seq||time(a)-time(b));
  const matches=inSegment(filter);
  const {ledger,sales}=salesIndex(orders,index,since,now);
  const {summary,first,readers}=buyersOf(sales,since,matches);
  return {ledger,summary,actions:actionsOf(index,since,matches,readers),
    comparison:comparison(index,sales,first,since,now,matches),
    visits:free?reconcileVisits(index,free,since,now):null};
}
