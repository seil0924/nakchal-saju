'use client';
import { kstYmd } from './kst';
import { cleanBirth, type BirthPass } from './birth-pass';
import { relatedSolarDate } from './reading-input';
import { migrateLegacy, peopleOf, savePerson } from './people';
import { sget } from './scope';

export type RecentBirth = Omit<BirthPass, 'gender'> & { gender?: 'M' | 'F' };

function usable(value: unknown): RecentBirth | null {
  const p = cleanBirth(value);
  if (!p || relatedSolarDate(p.birth, p.cal, p.leap) > kstYmd()) return null;
  return { ...p, gender: p.gender === 'M' || p.gender === 'F' ? p.gender : undefined };
}

export function recentBirth(other = false): RecentBirth | null {
  try {
    if (other) {
      const boss = usable(JSON.parse(sget('nv:card:boss') || 'null'));
      return boss && { ...boss, other: true };
    }
    migrateLegacy();
    for (const p of peopleOf('self')) {
      const me = usable({ ...p, birth: p.date, time: p.timeMode === 'N' ? undefined : p.time });
      if (me && !me.other) return me;
    }
  } catch { /* 저장소 사용이 불가능하면 직접 입력 */ }
  return null;
}

// 결과가 나온 뒤에만 호출한다. 날짜만 받는 도구를 써도 상세 정보는 유지한다.
export function rememberBirth(value: BirthPass, dateOnly = false) {
  if (value.other || value.skipSave) return;
  try {
    const p = usable(value);
    if (!p) return;
    migrateLegacy();
    const same = peopleOf('self').filter(x => x.date === p.birth && (x.cal || 'solar') === p.cal && !!x.leap === p.leap);
    const old = same.find(x => x.name === (p.name || '')) ?? same.find(x => !x.name || !p.name);
    const time = p.time || (dateOnly && old?.timeMode !== 'N' ? old?.time : null);
    savePerson({ kind: 'self', id: old?.id, name: p.name || old?.name, date: p.birth, cal: p.cal, leap: p.leap,
      time, city: p.time ? p.city : dateOnly ? old?.city : undefined, timeMode: time ? 'Y' : 'N',
      gender: p.gender || (dateOnly ? old?.gender : undefined) });
  } catch { /* 기기 저장 실패는 결과 열람을 막지 않는다. */ }
}
