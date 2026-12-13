// lib/people.ts — 통합 사람/업체 저장소 (사주아이식 선택 풀)
// 본인(대표)·법인·발주처·동업·협정 상대를 한 풀에 저장하고, 어디서든 골라 쓴다.
'use client';
import { birthDateError } from './reading-input';
import { koreaCity } from './korea-city';
import { scopedKey, srem } from './scope';

export type PersonKind = 'self' | 'legal' | 'client' | 'partner' | 'ally';
export type Person = {
  id: string;
  kind: PersonKind;
  name: string;
  date: string;                 // YYYY-MM-DD (생년월일/설립일)
  gender?: 'M' | 'F';
  city?: string;
  cal?: 'solar' | 'lunar';
  leap?: boolean;
  time?: string | null;         // HH:MM (self만)
  timeMode?: 'Y' | 'grid' | 'N';
};

export const KIND_LABEL: Record<PersonKind, string> = {
  self: '대표 · 본인', legal: '법인', client: '발주처', partner: '동업 상대', ally: '협정 상대',
};
export const KIND_HANJA: Record<PersonKind, string> = {
  self: '代', legal: '法', client: '宮', partner: '同', ally: '協',
};
export const KIND_DATELABEL: Record<PersonKind, string> = {
  self: '생년월일', legal: '설립일', client: '설립일', partner: '생년월일', ally: '설립일',
};

const KEY = 'nakchal_people_v1';
const newId = () => 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function loadPeople(): Person[] {
  if (typeof window === 'undefined') return [];
  try {
    const rows = JSON.parse(localStorage.getItem(scopedKey(KEY)) || '[]');
    if (!Array.isArray(rows)) return [];
    return rows.filter(p => p && KINDS.includes(p.kind) && typeof p.date === 'string' && typeof p.name === 'string');
  } catch { return []; }
}
export function peopleOf(kind: PersonKind): Person[] { return loadPeople().filter(p => p.kind === kind); }
function notifyPeople() {
  if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new Event('nv:people'));
}

function sameCalendar(a: Person, b: Partial<Person>) {
  return (a.cal || 'solar') === (b.cal || 'solar') && (a.cal !== 'lunar' || !!a.leap === !!b.leap);
}

export function savePerson(p: Partial<Person> & { kind: PersonKind; date: string }): Person {
  const rec: Person = { id: p.id || newId(), kind: p.kind, name: (p.name || '').trim(), date: p.date,
    gender: p.gender, city: p.time ? koreaCity(p.city) : undefined, cal: p.cal || 'solar', leap: p.cal === 'lunar' && !!p.leap, time: p.time ?? null, timeMode: p.timeMode };
  const arr = loadPeople().filter(x => !(x.kind === rec.kind && x.date === rec.date && x.name === rec.name && sameCalendar(x, rec)) && x.id !== rec.id);
  arr.unshift(rec);
  try { localStorage.setItem(scopedKey(KEY), JSON.stringify(arr.slice(0, 60))); notifyPeople(); } catch {}
  return rec;
}
function clearTransfer(date?: string) {
  for (const key of ['nakchal_birth_pass', 'nakchal_business_transfer']) {
    try {
      const value = JSON.parse(sessionStorage.getItem(scopedKey(key)) || 'null');
      if (!date || (value?.input || value)?.birth === date) sessionStorage.removeItem(scopedKey(key));
    } catch { /* 차단된 저장소 */ }
  }
}
export function forgetBoss() {
  srem('nv:card:boss');
  srem('nv:card:who');
  clearTransfer();
  notifyPeople();
}

export function removePerson(id: string) {
  const people = loadPeople();
  const target = people.find(x => x.id === id);
  if (!target) return;
  try {
    localStorage.setItem(scopedKey(KEY), JSON.stringify(people.filter(x => x.id !== id)));
    if (target.kind === 'self') {
      clearTransfer(target.date);
      // 통합 이전 화면에서 따로 적어 둔 사본도 삭제한다.
      const key = scopedKey('nakchal_self_v1');
      const old = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(old)) localStorage.setItem(key, JSON.stringify(old.filter(p => p?.birth !== target.date)));
    }
    notifyPeople();
  } catch { /* 차단된 저장소 */ }
}

// 기존 분산 저장(nakchal_self_v1 / _legal_v1 / _saved_targets_v1)을 1회 이관
export function migrateLegacy() {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(scopedKey(KEY))) return; // 이미 통합됨
    const out: Person[] = [];
    const self = JSON.parse(localStorage.getItem(scopedKey('nakchal_self_v1')) || '[]');
    for (const s of self) if (s?.birth) out.push({ id: newId(), kind: 'self', name: s.name || '', date: s.birth, gender: s.gender, city: koreaCity(s.city), cal: s.cal || 'solar', leap: !!s.leap, time: s.time ?? null, timeMode: s.timeMode });
    const legal = JSON.parse(localStorage.getItem(scopedKey('nakchal_legal_v1')) || '[]');
    for (const l of legal) if (l?.legal) out.push({ id: newId(), kind: 'legal', name: l.company || '', date: l.legal, cal: 'solar' });
    const tg = JSON.parse(localStorage.getItem(scopedKey('nakchal_saved_targets_v1')) || '[]');
    for (const t of tg) if (t?.date && ['client', 'partner', 'ally'].includes(t.kind)) out.push({ id: newId(), kind: t.kind, name: t.name || '', date: t.date, cal: 'solar' });
    if (out.length) localStorage.setItem(scopedKey(KEY), JSON.stringify(out.slice(0, 60)));
  } catch {}
}

// ── 전체 삭제·내보내기·가져오기 (2026-12-08, 낙찰사주 2.0 기획서 13번) ──
// 이 기기에 남긴 생년월일은 손님 것이다. 한 번에 지우고, 파일로 가져가고, 다른 기기에서 다시 넣을 수 있어야 한다.
// 공용 기기에서 저장했다가 지우는 경우가 있어 전체 삭제는 주소 없이 넘기는 값(sessionStorage)도 같이 지운다.
export const EXPORT_KIND = 'nakchalsaju-people';
export function clearPeople() {
  for (const key of [KEY, 'nakchal_self_v1', 'nakchal_legal_v1', 'nakchal_saved_targets_v1', 'nv:card:boss', 'nv:card:who']) {
    try { localStorage.removeItem(scopedKey(key)); } catch {}
  }
  // 계정 구분 전 홈에 저장한 대표님 정보도 전체 삭제 시 함께 정리한다.
  try { localStorage.removeItem('nv:card:boss'); localStorage.removeItem('nv:card:who'); } catch {}
  clearTransfer();
  notifyPeople();
}
export function exportPeople(now: Date = new Date()): string {
  return JSON.stringify({ kind: EXPORT_KIND, version: 1, exportedAt: now.toISOString(), people: loadPeople() }, null, 2);
}
const KINDS: PersonKind[] = ['self', 'legal', 'client', 'partner', 'ally'];
// 파일 내용을 읽어 지금 목록에 더한다. 같은 사람(종류·날짜·이름)은 한 번만 남긴다. 돌려주는 값은 새로 더한 수, 읽지 못하면 -1.
export function importPeople(text: string): number {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return -1; }
  const o = data as { kind?: unknown; people?: unknown };
  if (!o || o.kind !== EXPORT_KIND || !Array.isArray(o.people)) return -1;
  const cur = loadPeople();
  let added = 0;
  for (const raw of o.people as Record<string, unknown>[]) {
    if (!raw || !KINDS.includes(raw.kind as PersonKind) || typeof raw.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) continue;
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : '';
    const cal = raw.cal === 'lunar' ? 'lunar' : 'solar';
    const leap = cal === 'lunar' && raw.leap === true;
    if (raw.kind === 'self' && birthDateError(raw.date, cal, leap)) continue;
    if (cur.some(x => x.kind === raw.kind && x.date === raw.date && x.name === name && sameCalendar(x, { cal, leap }))) continue;
    if (cur.length >= 60) break;
    const time = typeof raw.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time) ? raw.time : null;
    cur.push({ id: newId(), kind: raw.kind as PersonKind, name, date: raw.date, gender: raw.gender === 'M' || raw.gender === 'F' ? raw.gender : undefined,
      cal, leap, time, city: time ? koreaCity(raw.city) : undefined, timeMode: time ? 'Y' : 'N' });
    added++;
  }
  if (added) { try { localStorage.setItem(scopedKey(KEY), JSON.stringify(cur.slice(0, 60))); notifyPeople(); } catch { return -1; } }
  return added;
}
