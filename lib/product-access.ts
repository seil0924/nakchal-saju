import { CAT_INFO, type CatKey } from './report-categories';
import type { VaultItem } from './vault';

const bundled: CatKey[] = ['daepyo','annual','duo'];
const yearReadings: CatKey[] = ['annual','calendar_year','newyear'];

export function productByName(label:string) {
  // 이름으로만 남은 예전 5,900원 동업자 구매도 가격과 무관하게 같은 상품이다.
  return (Object.keys(CAT_INFO) as CatKey[]).find(cat=>CAT_INFO[cat].name===label);
}
export function itemProduct(item:VaultItem) {
  return item.cat ?? productByName(item.label);
}

export function includedIn(cat:CatKey,product?:CatKey) {
  return product===cat || (product==='strategy' && bundled.includes(cat));
}

// 구매 기록만으로는 명식을 구별할 수 없다. 여러 사람의 구매가 있으면 보관함에서 고르게 한다.
export function purchasesFor(cat:CatKey, items:VaultItem[]) {
  const paid=items.filter(i=>i.unlocked);
  const direct=paid.filter(i=>itemProduct(i)===cat);
  return bundled.includes(cat) ? direct.concat(paid.filter(i=>itemProduct(i)==='strategy')) : direct;
}
export function purchaseFor(cat:CatKey, items:VaultItem[]) {
  return purchasesFor(cat,items)[0];
}
export function overlapsBundle(items:VaultItem[]) {
  return bundled.filter(cat=>!!purchaseFor(cat,items));
}

// 같은 해 일부를 다뤄도 구매 권한은 서로 다르다. 추천에서는 빼고 직접 찾아 왔다면 차이를 알려 준다.
export function samePeriod(cat:CatKey,product?:CatKey,today?:string) {
  const other=product==='strategy'?'annual':product;
  if(!other || other===cat || !yearReadings.includes(cat) || !yearReadings.includes(other))return false;
  return !(today && today>'2027-12-31' && (cat==='newyear'||other==='newyear'));
}
export function yearOverlap(cat:CatKey,items:VaultItem[],today?:string) {
  return items.find(item=>item.unlocked && samePeriod(cat,itemProduct(item),today));
}
