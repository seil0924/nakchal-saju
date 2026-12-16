'use client';
// lib/birth-pass.ts — 다른 화면에서 받은 생년월일·성함을 입력 화면(/reading)으로 넘기는 길(2026-12-08).
// 전에는 주소에 실었다(/reading?b=1971-07-16&n=홍길동). 주소는 GA 가 통째로 수집하고, 공유·뒤로 가기 기록에도 남는다.
// 기획서 5·13·15번: 생년월일·시각·성함은 주소·분석·광고 요청에 넣지 않는다.
// 그래서 값은 이 탭의 sessionStorage 에만 두고, 주소에는 '넘긴 값이 있다'는 표시(bp=1)만 붙인다.
// 새 탭으로 열면 값이 따라가지 않아 입력 화면이 빈 채로 열린다. 그건 받아들인다.
import {ownerStageOf, type OwnerStage} from './owner-stage';
import { koreaCity } from './korea-city';
import { scopedKey } from './scope';
import { birthDateError, validBirthTime, type Calendar } from './reading-input';

export type BirthPass = { ownerStage?:OwnerStage; birth: string; cal: Calendar; leap: boolean; name?: string; time?: string; city?: string; gender?: string; other?: true; skipSave?: true };

export const PASS_PARAM = 'bp';
// 옛 링크·즐겨찾기로 들어오면 아직 주소에 실려 있을 수 있는 칸. 읽은 뒤 주소에서 지운다.
export const LEGACY_PARAMS = ['b', 'n', 'time', 'gender', 'cal', 'leap', 'pa', 'pb'] as const;

const key = () => scopedKey('nakchal_birth_pass');

export function cleanBirth(v: unknown): BirthPass | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const cal: Calendar = o.cal === 'lunar' ? 'lunar' : 'solar';
  const leap = cal === 'lunar' && o.leap === true;
  if (typeof o.birth !== 'string' || birthDateError(o.birth, cal, leap)) return null;
  const name = typeof o.name === 'string' ? o.name.trim().slice(0, 12) : '';
  const gender = o.gender === 'M' || o.gender === 'F' ? o.gender : '';
  return { ...(ownerStageOf(o.ownerStage) && {ownerStage:ownerStageOf(o.ownerStage)}), ...(o.skipSave === true ? { skipSave: true as const } : {}), ...(o.other === true ? { other: true as const } : {}), birth: o.birth, cal, leap, ...(name ? { name } : {}), ...(validBirthTime(o.time) ? { time: o.time as string, ...(koreaCity(o.city) && { city: koreaCity(o.city) }) } : {}), ...(gender ? { gender } : {}) };
}

// 넘길 값을 이 탭에 적어 둔다. 링크를 누르는 순간(onClick)에 부른다. 저장이 막힌 브라우저에서는 false.
export function passBirth(input: BirthPass): boolean {
  // 새 값이 잘못되었거나 저장 공간이 모자라도 지난 생일이 전달되지 않게 한다.
  try { sessionStorage.removeItem(key()); } catch { return false; }
  const v = cleanBirth(input);
  if (!v) return false;
  try { sessionStorage.setItem(key(), JSON.stringify(v)); return true; } catch { return false; }
}

// 입력 화면이 읽는다. 주소에 표시(bp=1)가 있을 때만 값을 돌려준다.
export function readBirthPass(search: string): BirthPass | null {
  if (new URLSearchParams(search).get(PASS_PARAM) !== '1') return null;
  try {
    const raw = sessionStorage.getItem(key());
    sessionStorage.removeItem(key());
    return cleanBirth(JSON.parse(raw || 'null'));
  } catch { return null; }
}

// 옛 링크에 실려 온 값을 주소에서 걷어 낸 새 주소(경로+쿼리). 걷을 것이 없으면 null.
export function withoutBirthParams(pathname: string, search: string): string | null {
  const p = new URLSearchParams(search);
  if (!p.has('b') && !p.has('n') && !p.has('pa') && !p.has('pb')) return null;
  for (const k of LEGACY_PARAMS) p.delete(k);
  const qs = p.toString();
  return pathname + (qs ? '?' + qs : '');
}
