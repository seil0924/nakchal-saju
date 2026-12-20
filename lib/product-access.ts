import { CAT_INFO, type CatKey } from './report-categories';
import type { VaultItem } from './vault';

const bundled: CatKey[] = ['daepyo','annual','duo'];

export function productByName(label:string) {
  return (Object.keys(CAT_INFO) as CatKey[]).find(cat=>CAT_INFO[cat].name===label);
}

// 구매 '기록'은 같은 명식이라는 증명이 아니다. 권한 확인은 리포트를 다시 열 때만 한다.
export function purchaseFor(cat:CatKey, items:VaultItem[]) {
  const paid=items.filter(i=>i.unlocked);
  const named=paid.find(i=>(i.cat??productByName(i.label))===cat);
  if (named) return named;
  if (bundled.includes(cat)) return paid.find(i=>(i.cat??productByName(i.label))==='strategy');
}
export function overlapsBundle(items:VaultItem[]) {
  return bundled.filter(cat=>!!purchaseFor(cat,items));
}
