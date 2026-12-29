import { PRICE_SOLO } from './constants';
import { CAT_INFO, isCatKey } from './report-categories';
import type { ReportInput } from './report';

export const CALENDAR_KEYS = ['calendar','calendar_year','sajeong','bigyo'] as const;
export const calendarOffer=(cat?:string)=>CALENDAR_KEYS.some(k=>cat===k);
export const yearOffer=(cat?:string)=>cat==='annual'||cat==='newyear';
export const ownerOffer=(cat?:string)=>cat==='daepyo'||cat==='decade';
export const needsLongCycle=(cat?:string)=>ownerOffer(cat)||cat==='strategy';
export const soloInfo = {...CAT_INFO.strategy,price:PRICE_SOLO,name:'대표 세트 1인',needs:[],
  lead:'동업자 없이 내 사업 방향과 올해의 계획을 함께 정리해요.',
  gives:['대표 사주 10년과 고민별 조언','2027년 신년 풀이와 지금부터 절기 기준 열두 달','90일 자금 계산표와 입금 지연 비교','같은 대표의 기존 구매액 차감']};
export function offerFor(input:{cat?:string;solo?:boolean}){
  if(!isCatKey(input.cat))return null;
  return input.cat==='strategy'&&input.solo===true ? soloInfo : CAT_INFO[input.cat];
}

// 이전 대표 단독판은 기존 분량을 유지하고, 차액 승인 후 새 판으로 연다.
// 다른 이전 구매는 주문과 원본을 수정하지 않고 새 구성도 제공한다.
export function paidInput(input:ReportInput):ReportInput {
  if(!isCatKey(input.cat)||input.cat==='daepyo' || input.catalogVersion===2)return input;
  return {...input,catalogVersion:2};
}
