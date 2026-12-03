'use client';
import { isBusinessSheet, type BusinessBirth, type BusinessSheet } from './business-reading';
import { birthDateError } from './reading-input';
import { scopedKey } from './scope';

export type SavedBusiness = { input: BusinessBirth; sheet: BusinessSheet };
export const businessSaveKey = () => scopedKey('nakchal_business_v1');
export function savedBusiness(): SavedBusiness | null {
  try {
    const saved = JSON.parse(localStorage.getItem(businessSaveKey()) || 'null');
    return isBusinessSheet(saved?.sheet) && validInput(saved.input) ? saved : null;
  } catch { return null; }
}
function validInput(v: BusinessBirth | null): v is BusinessBirth {
  return !!v && ['solar', 'lunar'].includes(v.cal) && typeof v.leap === 'boolean' && !birthDateError(v.birth, v.cal, v.leap);
}

// 상세 풀이로 넘기는 생년월일은 이 탭에서만 읽는다. 주소와 공유 링크에는 넣지 않는다.
const transferKey = () => scopedKey('nakchal_business_transfer');
export function passBusinessBirth(input: BusinessBirth): string {
  try {
    const id = crypto.randomUUID();
    sessionStorage.setItem(transferKey(), JSON.stringify({ id, input }));
    return id;
  } catch { return ''; }
}
export function readBusinessBirth(id: string | null): BusinessBirth | null {
  if (!id) return null;
  try {
    const v = JSON.parse(sessionStorage.getItem(transferKey()) || 'null');
    return v?.id === id && validInput(v.input) ? v.input : null;
  } catch { return null; }
}
