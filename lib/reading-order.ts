type Chapter = { mk?: string; passLock?: boolean; tier: 'free' | 'taekil' | 'full'; free: boolean; html: string };
export const RANK = { free: 0, taekil: 1, full: 2 } as const;
export type Access = 'free' | 'included' | 'locked' | 'pending';

// 화면 순서만 바꾼다. 목차와 구매 후 자동 펼침은 원래 장 번호를 참조한다.
export function readingOrder<T extends Chapter>(sections: T[], level: number) {
  const groups: Record<Access, { sec: T; i: number }[]> = { free: [], included: [], locked: [], pending: [] };
  sections.forEach((sec, i) => {
    // 발주처와 택일은 무료 요약을 제공하던 장 안에 구매한 내용이 추가된다.
    const upgraded = (sec.mk === '處' && sec.passLock === false) || (sec.mk === '率' && level >= 1);
    const access = (RANK[sec.tier] ?? 2) > level ? 'locked' : !sec.html ? 'pending' : sec.free && !upgraded ? 'free' : 'included';
    groups[access].push({ sec, i });
  });
  return (Object.keys(groups) as Access[]).flatMap(access =>
    groups[access].map((chapter, position, group) => ({
      ...chapter, access, first: position === 0, last: position === group.length - 1, count: group.length,
    })));
}
