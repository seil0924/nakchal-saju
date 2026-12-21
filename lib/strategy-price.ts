import 'server-only';
import { PRICE_STRATEGY, PRICE_OWNER, PRICE_DUO, PRICE_ANNUAL } from './constants';
import { buyerKeyFromCookie } from './buyer';
import { purchasedReceipts, type Receipt, type CheckoutReport } from './store';
import type { ReportInput } from './report';

const caps = {daepyo:PRICE_OWNER, duo:PRICE_DUO, annual:PRICE_ANNUAL};
type Part = keyof typeof caps;
export type StrategyQuote = { price:number; credit:number; parts:{cat:Part;amount:number}[] };
const clean=(s?:string|null)=>s?.normalize('NFC').trim() || '';
const compatible=(a?:string|null,b?:string|null)=>!clean(a)||!clean(b)||clean(a)===clean(b);

// 이어보기는 이름을 복사하지 않는다. 사업 고민·대표 단계는 명식의 일부가 아니다.
// 입력이 있는 두 이름/성별이 다르거나 시각·보정 지역이 달라지는 경우에는 합치지 않는다.
function sameBirth(a:ReportInput,b:ReportInput){
  return !!a.birth && a.birth===b.birth && (a.cal??'solar')===(b.cal??'solar') &&
    (a.cal!=='lunar'||!!a.leap===!!b.leap) && clean(a.time)===clean(b.time) &&
    (!a.time || clean(a.city)===clean(b.city)) && compatible(a.gender,b.gender) && compatible(a.name,b.name);
}

export function quoteFor(input:ReportInput,receipts:Receipt[]):StrategyQuote {
  const best = new Map<Part,number>();
  for(const {input:prior,amount} of receipts){
    const cat=prior.cat;
    if(!Number.isSafeInteger(amount)||amount<=0||!sameBirth(input,prior))continue;
    if(cat!=='daepyo'&&cat!=='duo'&&cat!=='annual')continue;
    if(cat==='duo'&&(!input.partner||input.partner!==prior.partner||!compatible(input.partnerName,prior.partnerName)))continue;
    best.set(cat,Math.max(best.get(cat)??0,Math.min(amount,caps[cat])));
  }
  const parts=Array.from(best,([cat,amount])=>({cat,amount}));
  const credit=Math.min(PRICE_STRATEGY,parts.reduce((sum,p)=>sum+p.amount,0));
  return {price:PRICE_STRATEGY-credit,credit,parts};
}

// 조회와 주문에서 동일한 기준으로 재계산한다. 입력한 연락처만으로 과거 결제를 조회하지 않는다.
export async function strategyQuote(report:CheckoutReport,uid:string|null,t:unknown,buyerKey?:string) {
  const owner=!!uid&&uid===report.owner;
  const token=!!report.token&&report.token!==report.id&&t===report.token;
  if(report.input.cat!=='strategy'||(!owner&&(!token||report.owner)))return null;
  const cookie=buyerKeyFromCookie();
  const account=owner?uid:null;
  const device=buyerKey===undefined||cookie===buyerKey?cookie:null;
  const rows=account||device?await purchasedReceipts(account,device):[];
  return quoteFor(report.input,rows);
}
