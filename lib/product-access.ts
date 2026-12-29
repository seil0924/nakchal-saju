import { CAT_INFO, type CatKey } from './report-categories';
import { calendarOffer, offerFor, ownerOffer, soloInfo, yearOffer } from './offers';
import type { VaultItem } from './vault';

// 찾기 결과는 결제 당시 상품명만 있는 경우도 있다. 현재 이름이 같은 진입점은 대표 주소를 고른다.
const oldLabels:Partial<Record<CatKey,string>>={
  daepyo:'대표 사주',decade:'10년 재물운과 사업 대운',annual:'연간 사업운 분석',newyear:'2027년 신년 사업운',
  sajeong:'투찰 택일 사주',calendar:'사업운 캘린더 · 30일',calendar_year:'사업운 캘린더 · 연간',bigyo:'후보 날짜 비교',
  balju:'발주처 사주',gunghap:'협정·궁합 사주',ijeon:'자리 사주',duo:'동업자 심층 궁합',strategy:'종합 사업가 사주',
};
export function productByName(label:string):CatKey|undefined {
  if(label===soloInfo.name)return 'strategy';
  for(const cat of ['daepyo','annual','calendar'] as const)if(label===CAT_INFO[cat].name)return cat;
  return (Object.keys(CAT_INFO) as CatKey[]).find(cat=>CAT_INFO[cat].name===label||oldLabels[cat]===label);
}
export function receiptProduct(label:string){
  const cat=productByName(label);
  const solo=label===soloInfo.name;
  return {cat,...(solo&&{solo:true}),...(cat && (solo||CAT_INFO[cat].name===label) && {catalogVersion:2 as const})};
}
export function itemProduct(item:VaultItem) {
  return item.cat ?? productByName(item.label);
}
export function isLegacyOwner(item:VaultItem){
  return itemProduct(item)==='daepyo' && item.catalogVersion!==2 && item.label!==CAT_INFO.daepyo.name;
}
const single=(item:VaultItem)=>item.solo===true||item.label===soloInfo.name;
export function vaultTitle(item:VaultItem){
  const cat=itemProduct(item);
  if(cat==='daepyo' && item.unlocked && isLegacyOwner(item))return '대표 사주';
  return offerFor({cat,solo:single(item)})?.name??item.label;
}

// 보관함의 화면 안내용이다. 실제 대상·기간·결제액·열람 권한은 서버가 다시 확인한다.
export function includedIn(cat:CatKey,product?:CatKey,{solo=false,legacyOwner=false,wantSolo=false}={}){
  if(!product)return false;
  if(product==='strategy'){
    if(cat==='strategy')return wantSolo||!solo;
    return ownerOffer(cat)||yearOffer(cat)||(!solo&&cat==='duo');
  }
  if(ownerOffer(product))return !legacyOwner && ownerOffer(cat);
  if(yearOffer(product))return yearOffer(cat);
  if(calendarOffer(product))return calendarOffer(cat);
  // 공동도급은 별도 회사의 정보가 필요하므로 사람끼리의 동업 심층으로 대체할 수 없다.
  return cat===product;
}
export function purchasesFor(cat:CatKey,items:VaultItem[],wantSolo=false) {
  const paid=items.filter(i=>i.unlocked&&includedIn(cat,itemProduct(i),{solo:single(i),legacyOwner:isLegacyOwner(i),wantSolo}));
  // 같은 진입점의 구매를 먼저 보여 준다. 다른 명식까지 하나로 합치지 않는다.
  return paid.sort((a,b)=>Number(itemProduct(b)===cat)-Number(itemProduct(a)===cat));
}
export function purchaseFor(cat:CatKey,items:VaultItem[]) {
  return purchasesFor(cat,items)[0];
}
export function overlapsBundle(items:VaultItem[],solo=false) {
  const parts:CatKey[]=solo?['daepyo','annual']:['daepyo','annual','duo'];
  return parts.filter(cat=>!!purchaseFor(cat,items));
}

// 연간 일정표와 월별 심층 풀이는 주제가 겹쳐도 서로의 열람권이 아니다.
export function samePeriod(cat:CatKey,product?:CatKey) {
  return (calendarOffer(cat)&&(yearOffer(product)||product==='strategy')) ||
    (yearOffer(cat)&&calendarOffer(product));
}
export function yearOverlap(cat:CatKey,items:VaultItem[]) {
  return items.find(item=>item.unlocked && samePeriod(cat,itemProduct(item)));
}
