'use client';
import { scopedKey } from './scope';
import { isCatKey, type CatKey } from './report-categories';
import { requestJSON } from './purchase-client';

export type VaultItem = { id: string; label: string; when: number; unlocked: boolean; cat?: CatKey; solo?:boolean; catalogVersion?:2 };
const KEY = 'nakchal_vault_v1';

function records(raw: unknown): VaultItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(r => typeof r?.id === 'string' && /^[\w-]+$/.test(r.id)).map(r => ({
    id:r.id, label: typeof r.label === 'string' && r.label ? r.label : '사주 리포트',
    when: Number.isFinite(r.when) ? r.when : 0, unlocked:r.unlocked===true,
    ...(isCatKey(r.cat) && {cat:r.cat}),
    ...(r.catalogVersion===2 && {catalogVersion:2 as const}),
    ...(r.solo===true && {solo:true}),
  }));
}
export function listVault(): VaultItem[] {
  try { return records(JSON.parse(localStorage.getItem(scopedKey(KEY)) || '[]')); } catch { return []; }
}
function save(list: VaultItem[]) {
  // 결제 기록은 무료 시도로 밀려나지 않게 한다. 무료 기록만 최근 50개로 제한한다.
  let free = 0;
  try { localStorage.setItem(scopedKey(KEY), JSON.stringify(list.filter(r => r.unlocked || ++free <= 50))); } catch {}
}

export function recordReport(item: VaultItem) {
  const list = listVault();
  const prior = list.find(x => x.id === item.id);
  const merged = prior ? { ...item, cat:item.cat ?? prior.cat, label:prior.label || item.label,
    catalogVersion:item.catalogVersion??prior.catalogVersion,solo:item.solo??prior.solo } : item;
  save([merged, ...list.filter(x => x.id !== item.id)]);
}
export function markUnlocked(id: string) {
  save(listVault().map(x => x.id === id ? { ...x, unlocked: true } : x));
}
export function removeVault(id: string) {
  save(listVault().filter(x => x.id !== id));
}

// 보관함과 다음 풀이 추천은 같은 구매 기록을 본다. 실제 열람 권한은 매번 서버에서 확인한다.
export async function myReports(): Promise<VaultItem[]> {
  const scope = scopedKey(KEY);
  try {
    const {ok,data} = await requestJSON('/api/reports/mine');
    if (!ok || scopedKey(KEY)!==scope) return listVault();
    const all = new Map(listVault().map(x=>[x.id,x]));
    for (const r of records(data.reports)) {
      const prev = all.get(r.id);
      all.set(r.id,prev ? {...prev,...r,when:r.when || prev.when,cat:r.cat ?? prev.cat,label:r.label==='사주 리포트'?prev.label:r.label} : r);
    }
    return [...all.values()].sort((a,b)=>b.when-a.when);
  } catch { return listVault(); }
}
