import { expect, it } from 'vitest';
import { readingOrder } from '../reading-order';

const sections = [
  { tier: 'full', free: false, html: '' },
  { tier: 'free', free: true, html: '무료' },
  { tier: 'taekil', free: false, html: '날짜' },
  { tier: 'free', free: true, html: '무료 둘' },
  { tier: 'full', free: false, html: '' },
] as const;
it('무료와 기존 구매를 먼저 보여주고 목차의 원래 번호를 유지한다', () => {
  const rows = readingOrder([...sections], 1);
  expect(rows.map(r => r.i)).toEqual([1, 3, 2, 0, 4]);
  expect(rows.filter(r => r.last && r.access === 'locked').map(r => r.i)).toEqual([4]);
  expect(rows.filter(r => r.first).map(r => [r.access, r.count])).toEqual([['free',2], ['included',1], ['locked',2]]);
});
it('열린 장과 준비 중인 장을 재결제 대상으로 표시하지 않는다', () => {
  expect(readingOrder([...sections], 2).map(x => x.access)).toEqual(['free','free','included','pending','pending']);
});
it('무료 요약에 패스와 30일 상세가 추가되면 열린 상세로 표시한다', () => {
  const free = { tier: 'free' as const, free: true, html: '요약과 상세' };
  const rows = readingOrder([{ ...free, mk: '處', passLock: false }, { ...free, mk: '率' }], 1);
  expect(rows.map(x => x.access)).toEqual(['included', 'included']);
  expect(readingOrder([{ ...free, mk: '處', passLock: true }], 0)[0].access).toBe('free');
});
