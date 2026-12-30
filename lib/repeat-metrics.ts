import 'server-only';
import {PRICE_OWNER, PRICE_SOLO} from './constants';
import {listings, type ListingKey} from './offer-menu';
import type {FunnelRow} from './funnel';
import type {Channel, Device, Screen} from './visit';
import {fingerprint, stepOf, type Step} from './visit-server';

export type RepeatOrder={
  payment_id:string; created_at:string; paid_at:string|null; status:string; amount:number;
  customer:string|null; test:boolean; reading?:string;
  product:ListingKey|'legacyOwner'|'other'|null;
};
type Source={channel:Channel|'unknown'; device:Device|'unknown'};
type ProductCount={product:string;buyers:number;repeaters:number;sameProduct:number};
export type RepeatCounts={
  payments:number; owners:number; eligible:number; moved:number; attempted:number; approved:number;
  products:ProductCount[];
};
export type RepeatMetrics={
  overall:RepeatCounts;
  byChannel:(RepeatCounts & Pick<Source,'channel'>)[];
  byDevice:(RepeatCounts & Pick<Source,'device'>)[];
  bySegment:(RepeatCounts & Source)[];
  unidentified:number;
};
type Session={visitor:string;channel:Channel;entry?:Screen;test:boolean;steps:Step[]};
type Purchase={order:RepeatOrder;at:number;session?:Session};
type Anchor={customer:string;at:number};
const empty=():RepeatCounts=>({payments:0,owners:0,eligible:0,moved:0,attempted:0,approved:0,products:[]});

function group<K,V>(map:Map<K,V>,key:K,create:()=>V){
  const existing=map.get(key);
  if(existing!==undefined)return existing;
  const next=create();
  map.set(key,next);
  return next;
}

// 구매자 정보가 없는 방문 기록은 서버가 발급한 주문 연결값으로만 결제와 연결한다.
// 같은 기기를 여러 고객이 쓴 경우, 원래 풀이를 특정할 수 없는 이동은 귀속하지 않는다.
export function visitIndex(rows:FunnelRow[],orders:RepeatOrder[],now:number){
  const sessions=new Map<string,Session>();
  const linked=new Map<string,Session>();
  const moves:{session:Session;reading?:string;at:number}[]=[];
  const tests=new Set(orders.filter(p=>p.test).map(p=>fingerprint(p.payment_id)));
  const testReadings=new Set(orders.flatMap(p=>p.test&&p.reading?[fingerprint(p.reading)]:[]));
  for(const row of rows){
    const s=stepOf(row);
    if(!s || Date.parse(s.at)>now)continue;
    const session=group(sessions,s.visitor+':'+s.session,():Session=>({visitor:s.visitor,channel:s.channel,test:false,steps:[]}));
    session.steps.push(s);
    if('order' in s){
      if(tests.has(s.order))session.test=true;
      linked.set(s.order,session);
      continue;
    }
    if(s.screen.reading && testReadings.has(s.screen.reading))session.test=true;
    if(s.seq===1 && !s.screen.action && !session.entry)session.entry=s.screen;
    if(s.screen.action==='solo_move')moves.push({session,reading:s.screen.reading,at:Date.parse(s.at)});
  }
  return {linked,moves,sessions,testReadings};
}

function label(product:NonNullable<RepeatOrder['product']>){
  if(product==='other')return '기타 유료 상품';
  if(product==='legacyOwner')return '대표 사주 (이전판)';
  return listings[product].name;
}

export function repeatMetrics(rows:FunnelRow[],orders:RepeatOrder[],since:number,now:number,index=visitIndex(rows,orders,now)):RepeatMetrics{
  const overall=empty();
  const channels=new Map<Source['channel'],RepeatCounts>();
  const devices=new Map<Source['device'],RepeatCounts>();
  const segments=new Map<string,RepeatCounts & Source>();
  function groups(session?:Session){
    const channel=session?.channel??'unknown',device=session?.entry?.device??'unknown';
    return [overall,group(channels,channel,empty),group(devices,device,empty),
      group(segments,channel+':'+device,()=>({...empty(),channel,device}))];
  }
  const {linked,moves}=index;
  const purchases=new Map<string,Purchase[]>();
  const attempts=new Map<string,RepeatOrder[]>();
  const seen=new Set<string>();
  let unidentified=0;
  for(const order of orders){
    if(!order.payment_id || order.test || seen.has(order.payment_id) ||
      !Number.isSafeInteger(order.amount) || order.amount<=0)continue;
    seen.add(order.payment_id);
    const {customer,product}=order;
    if(customer && product==='solo' && order.amount===PRICE_SOLO-PRICE_OWNER){
      group(attempts,customer,()=>[]).push(order);
    }
    const at=Date.parse(order.paid_at??'');
    if(order.status!=='paid'||!(at>=since && at<=now))continue;
    const visit=linked.get(fingerprint(order.payment_id));
    const session=visit?.test?undefined:visit;
    for(const g of groups(session))g.payments++;
    if(!product)continue;
    if(!customer){unidentified++;continue;}
    group(purchases,customer,()=>[]).push({order,at,session});
  }

  const byVisitor=new Map<string,Anchor|null>();
  const byReading=new Map<string,Anchor|null>();
  const owners=new Map<string,Purchase>();
  const eligible=new Map<string,Purchase>();
  function remember(index:Map<string,Anchor|null>,key:string,customer:string,at:number){
    const prior=index.get(key);
    if(prior===undefined)index.set(key,{customer,at});
    else if(prior?.customer!==customer)index.set(key,null);
    else prior.at=Math.min(prior.at,at);
  }
  for(const [customer,history] of purchases){
    history.sort((a,b)=>a.at-b.at);
    const first=new Map<RepeatOrder['product'],Purchase>();
    const again=new Set<RepeatOrder['product']>();
    for(const purchase of history){
      const {order,session,at}=purchase;
      const prev=first.get(order.product);
      if(!prev)first.set(order.product,purchase);
      else if(prev.at<at)again.add(order.product);
      if(order.product!=='daepyo' || order.amount!==PRICE_OWNER)continue;
      if(!owners.has(customer))owners.set(customer,purchase);
      // 새 이동 이벤트를 기록할 수 있었던 방문만 이동률 분모에 넣는다.
      if(session?.entry?.milestones!==2)continue;
      if(!eligible.has(customer))eligible.set(customer,purchase);
      remember(byVisitor,session.visitor,customer,at);
      if(order.reading)remember(byReading,fingerprint(order.reading),customer,at);
    }
    // 상품마다 첫 구매의 유입·기기에 한 번 귀속한다. 재방문이나 다른 기기에서 산 상품도 원장으로 확인한다.
    for(const [key,p] of first){
      if(!key)continue;
      const product=label(key);
      for(const g of groups(p.session)){
        let row=g.products.find(r=>r.product===product);
        if(!row){row={product,buyers:0,repeaters:0,sameProduct:0};g.products.push(row);}
        row.buyers++;
        if(history[history.length-1].at>p.at)row.repeaters++;
        if(again.has(key) && key!=='other')row.sameProduct++;
      }
    }
  }
  const movedAt=new Map<string,number>();
  for(const move of moves){
    if(move.session.test)continue;
    const owner=move.reading?byReading.get(move.reading):byVisitor.get(move.session.visitor);
    if(owner && move.at>=owner.at)movedAt.set(owner.customer,Math.min(movedAt.get(owner.customer)??Infinity,move.at));
  }
  for(const [customer,first] of owners){
    const anchor=eligible.get(customer);
    const moved=movedAt.get(customer);
    const started=(attempts.get(customer)??[]).filter(o=>{
      const created=Date.parse(o.created_at);
      return moved!==undefined && created>=moved && created<=now;
    });
    const approved=started.some(o=>o.status==='paid' && !!o.paid_at &&
      Date.parse(o.paid_at)>=Date.parse(o.created_at) && Date.parse(o.paid_at)<=now);
    for(const g of groups((anchor??first).session)){
      g.owners++;
      if(anchor)g.eligible++;
      if(moved!==undefined)g.moved++;
      if(started.length)g.attempted++;
      if(approved)g.approved++;
    }
  }
  for(const g of [overall,...channels.values(),...devices.values(),...segments.values()]){
    g.products.sort((a,b)=>b.buyers-a.buyers || a.product.localeCompare(b.product,'ko'));
  }
  return {overall,unidentified,
    byChannel:Array.from(channels,([channel,counts])=>({channel,...counts})),
    byDevice:Array.from(devices,([device,counts])=>({device,...counts})),
    bySegment:Array.from(segments.values())};
}
