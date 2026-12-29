import 'server-only';
import { PRICE_BALJU_PASS, PRICE_OWNER, PRICE_DUO, PRICE_SOLO, PRICE_STRATEGY } from './constants';
import { buyerKeyFromCookie } from './buyer';
import { purchasedReceipts, type Receipt, type CheckoutReport } from './store';
import { calendarOffer, offerFor, ownerOffer, yearOffer } from './offers';
import { canSellCat, isCatKey, type CatKey } from './report-categories';
import type { ReportInput } from './report';

type Part={cat:CatKey|'solo';amount:number};
export type StrategyQuote={base:number;name:string;price:number;credit:number;parts:Part[]};
const clean=(s?:string|null)=>typeof s==='string'?s.normalize('NFC').trim():'';
const compatible=(a?:string|null,b?:string|null)=>!clean(a)||!clean(b)||clean(a)===clean(b);
function sameBirth(a:ReportInput,b:ReportInput){
  return !!a.birth && a.birth===b.birth && (a.cal??'solar')===(b.cal??'solar') &&
    (a.cal!=='lunar'||!!a.leap===!!b.leap) && clean(a.time)===clean(b.time) &&
    (!a.time || clean(a.city)===clean(b.city)) && compatible(a.gender,b.gender) && compatible(a.name,b.name);
}
function samePartner(a:ReportInput,b:ReportInput){
  return !!a.partner&&a.partner===b.partner&&compatible(a.partnerName,b.partnerName);
}
const valid=(r:Receipt)=>Number.isSafeInteger(r.amount)&&r.amount>0;
function finish(offer:{name:string;price:number},parts:Part[]):StrategyQuote {
  const {name,price:base}=offer;
  let price=base;
  const used:Part[]=[];
  for(const p of parts){
    const amount=Math.min(price,p.amount);
    if(amount>0){used.push({...p,amount});price-=amount;}
  }
  return {base,name,price,credit:base-price,parts:used};
}

// 같은 상품을 여러 번 결제한 기록은 한 번만 사용한다. 보유한 기본판과
// 해당 기본판에서 올린 차액은 합치되, 업그레이드한 상품의 가격을 넘기지 않는다.
export function quoteFor(input:ReportInput,receipts:Receipt[]):StrategyQuote {
  const offer=offerFor(input);
  if(!offer)throw new Error('invalid_product');
  const eligible=receipts.filter(r=>valid(r)&&sameBirth(input,r.input));
  const best=(match:(p:ReportInput)=>boolean,limit=Number.MAX_SAFE_INTEGER)=>
    eligible.reduce((m,r)=>match(r.input)?Math.max(m,Math.min(limit,r.amount)):m,0);
  const {cat}=input;
  const part=(cat:Part['cat'],amount:number):Part=>({cat,amount});
  if(calendarOffer(cat))return finish(offer,[part('calendar',best(p=>calendarOffer(p.cat)))]);
  if(cat==='balju')return finish(offer,[part('balju',best(p=>p.cat==='balju'&&!!input.client&&p.client===input.client&&clean(input.clientName)===clean(p.clientName)))]);
  if(cat==='daeun')return finish(offer,[part(cat,best(p=>p.cat===cat&&!!input.legal&&p.legal===input.legal&&compatible(p.legalName,input.legalName)))]);
  if(cat==='ijeon')return finish(offer,[part(cat,best(p=>p.cat===cat&&!!input.jari&&JSON.stringify(p.jari)===JSON.stringify(input.jari)))]);
  const withPartner=(p:ReportInput)=>samePartner(input,p);
  const basics=best(p=>p.cat==='gunghap'&&withPartner(p),990);
  const deep=best(p=>p.cat==='duo'&&withPartner(p),PRICE_DUO);
  const duo=Math.min(PRICE_DUO,basics+deep);
  const paired=best(p=>p.cat==='strategy'&&!p.solo&&withPartner(p),PRICE_STRATEGY);
  if(cat==='gunghap'){
    const company=best(p=>p.cat==='gunghap'&&!!input.ally&&p.ally===input.ally&&compatible(input.allyName,p.allyName));
    const hasBoth=!!input.ally&&!!input.partner;
    const person=basics||deep||paired;
    return finish(offer,[part(cat,hasBoth?Math.min(person,company):input.ally?company:person)]);
  }
  if(cat==='duo')return finish(offer,[part(paired?'strategy':deep?'duo':'gunghap',paired?PRICE_DUO:duo)]);

  const oldOwner=best(p=>p.cat==='daepyo'&&p.catalogVersion!==2,3900);
  const newOwner=best(p=>ownerOffer(p.cat)&&p.catalogVersion===2,PRICE_OWNER);
  const owner=Math.max(best(p=>p.cat==='decade'&&p.catalogVersion!==2,5900),Math.min(PRICE_OWNER,oldOwner+newOwner));
  const annual=best(p=>yearOffer(p.cat),9900);
  const boughtSolo=best(p=>p.cat==='strategy'&&p.solo===true,PRICE_SOLO);
  const priorPair=best(p=>p.cat==='strategy'&&!p.solo,PRICE_SOLO)>0?PRICE_SOLO:0;
  if(ownerOffer(cat)||yearOffer(cat)){
    if(priorPair||boughtSolo)return finish(offer,[part(priorPair?'strategy':'solo',offer.price)]);
    return finish(offer,[ownerOffer(cat)?part('daepyo',owner):part('annual',annual)]);
  }
  // 1인 세트를 차액으로 샀다면 선구매한 대표·연간과 합쳐 하나의 세트로 본다.
  // 다른 동업자의 보고서는 개인 부분만 인정하고 동업자 한 명분은 새로 선택한다.
  const personal=owner+annual;
  const baseCredit=Math.max(priorPair,Math.min(PRICE_SOLO,personal+boughtSolo));
  const parts=baseCredit>personal?[part(priorPair>=baseCredit?'strategy':'solo',baseCredit)]:[part('daepyo',owner),part('annual',annual)];
  if(!input.solo){
    if(paired)return finish(offer,[part('strategy',PRICE_STRATEGY)]);
    parts.push(part(deep?'duo':'gunghap',duo));
  }
  return finish(offer,parts);
}

function passQuote(receipts:Receipt[],subject?:ReportInput){
  const rows=receipts.filter(r=>valid(r)&&r.input.cat==='balju'&&r.input.client);
  // 전체권 자체는 계정/구매자 단위. 서로 다른 명식의 단건을 섞지 않는다.
  let credit=0;
  for(const person of subject?[subject]:rows.map(r=>r.input)){
    const byClient=new Map<string,number>();
    for(const {input,amount} of rows)if(sameBirth(person,input)){
      const key=JSON.stringify([input.client,clean(input.clientName)]);
      byClient.set(key,Math.max(byClient.get(key)??0,Math.min(990,amount)));
    }
    credit=Math.max(credit,[...byClient.values()].reduce((a,b)=>a+b,0));
  }
  return finish({price:PRICE_BALJU_PASS,name:'발주처 궁합 전체'},[{cat:'balju',amount:credit}]);
}

export function selection(report:CheckoutReport,picked:unknown,gender:unknown){
  const original=report.input;
  const cat=isCatKey(original.cat)?original.cat:canSellCat(picked,original)?picked:null;
  if(!cat)return null;
  return {...original,cat,...(!original.gender&&(gender==='M'||gender==='F')?{gender:gender as 'M'|'F'}:{})};
}

// 같은 계정 또는 구매 기록 찾기에서 인증한 기기만 사용한다. 구매 폼에 적은 번호로
// 신규 조회하지 않는다. 결제 준비에서도 다시 계산하고 견적이 달라졌으면 주문을 중단한다.
export async function strategyQuote(report:CheckoutReport|null,uid:string|null,t:unknown,buyerKey?:string,
  options:{cat?:unknown;gender?:unknown;sku?:unknown}={}) {
  const pass=options.sku==='baljuPass';
  const owner=!!uid&&uid===report?.owner;
  const token=!!report?.token&&report.token!==report.id&&t===report.token;
  if(report&&!owner&&(!token||report.owner))return null;
  const input=report?selection(report,options.cat,options.gender):null;
  if(!pass&&!input)return null;
  const cookie=buyerKeyFromCookie();
  const account=pass||owner?uid:null;
  const device=buyerKey===undefined||cookie===buyerKey?cookie:null;
  const rows=account||device?await purchasedReceipts(account,device):[];
  return pass?passQuote(rows,report?.input):quoteFor(input!,rows);
}
