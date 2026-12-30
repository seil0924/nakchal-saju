import {listings,partnerStart,soloStart} from './offer-menu';
import {purchasesFor} from './product-access';
import type {VaultItem} from './vault';

// 사용 목적과 상품의 연결을 가격표와 구매한 책에서 함께 쓴다.
export const choiceLabels = {
  daepyo:'내 사업 성향과 앞으로 10년',
  annual:'다음 달을 포함한 월별 사업 계획',
  daeun:'설립일로 보는 우리 회사의 흐름',
  calendar:'중요한 계약과 입찰 일정',
  balju:'새로 거래할 발주처와의 궁합',
  duo:'동업자와 나눌 일과 돈',
  solo:'내 10년 흐름과 월별 계획을 한 번에',
  strategy:'동업자와 함께 세울 사업 계획',
};
export type ChoiceKey=keyof typeof choiceLabels;

export function productChoice(key:ChoiceKey,items:VaultItem[]){
  const cat=key==='solo'?'strategy':key;
  // 보관함은 같은 기기의 다른 사람이나 다른 발주처도 포함할 수 있다.
  // 구매 기록은 다시 열기 링크에만 사용하며 이 목록으로 차감액을 정하지 않는다.
  const owned=purchasesFor(cat,items,key==='solo');
  const href=key==='solo'?soloStart:key==='strategy'?partnerStart:'/product/'+key;
  const reopen=owned.length===1?'/report/'+encodeURIComponent(owned[0].id):owned.length?'/vault':undefined;
  return {...listings[key],label:choiceLabels[key],href,reopen};
}
