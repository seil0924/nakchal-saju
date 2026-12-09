import { describe, it, expect } from 'vitest';
import { bidView, readBids, bidError, daysBetween, type WinDay } from './bid-window';

const D = (ymd: string, tone: WinDay['tone'], o: Partial<WinDay> = {}): WinDay =>
  ({ ymd, label: ymd.slice(5), short: ymd.slice(5), tone, weekend: false, holiday: null, hours: 1, ...o });
const days = [
  D('2026-12-09', 'mid'), D('2026-12-10', 'hold'), D('2026-12-11', 'go', { hours: 1 }),
  D('2026-12-12', 'go', { weekend: true }), D('2026-12-13', 'go', { weekend: true }),
  D('2026-12-14', 'go', { hours: 3 }), D('2026-12-15', 'mid'),
];

describe('bidView', () => {
  it('마감까지 평일 중 넣기 편한 날을, 시진 많은 날부터 둘 고른다', () => {
    const v = bidView({ id: 'a', name: '', deadline: '2026-12-15' }, days, '2026-12-09');
    expect(v.dday).toBe(6);
    expect(v.best.map(d => d.ymd)).toEqual(['2026-12-14', '2026-12-11']);
    expect(v.open).toHaveLength(5);
    expect(v.line).toContain('가장 편합니다');
    expect(v.compare).toEqual(['2026-12-09', '2026-12-11', '2026-12-14']);
  });
  it('주말은 넣기 편해도 고르지 않는다', () => {
    const v = bidView({ id: 'a', name: '', deadline: '2026-12-13' }, days, '2026-12-11');
    expect(v.best.map(d => d.ymd)).toEqual(['2026-12-11']);
  });
  it('편한 날이 없으면 무난한 날을 말한다', () => {
    const v = bidView({ id: 'a', name: '', deadline: '2026-12-10' }, days, '2026-12-09');
    expect(v.best.map(d => d.ymd)).toEqual(['2026-12-09']);
    expect(v.line).toContain('무난합니다');
  });
  it('남은 평일이 없으면 그렇게 말한다', () => {
    const v = bidView({ id: 'a', name: '', deadline: '2026-12-13' }, days, '2026-12-12');
    expect(v.best).toHaveLength(0);
    expect(v.line).toContain('남은 평일이 없습니다');
  });
  it('받아 둔 날보다 먼 마감은 알린다', () => {
    const v = bidView({ id: 'a', name: '', deadline: '2027-01-20' }, days, '2026-12-09');
    expect(v.beyond).toBe(true);
    expect(v.line).toContain('30일 넘는 날');
  });
});

describe('readBids', () => {
  it('지난 마감과 깨진 항목을 버리고 마감 순으로 정렬한다', () => {
    const raw = JSON.stringify([
      { id: '1', name: '나중', deadline: '2026-12-20' }, { id: '2', name: '지남', deadline: '2026-12-01' },
      { id: '3', name: '먼저', deadline: '2026-12-10' }, { bad: true }, { id: '4', name: 'x', deadline: '12/30' },
    ]);
    expect(readBids(raw, '2026-12-09').map(b => b.name)).toEqual(['먼저', '나중']);
  });
  it('읽을 수 없으면 빈 목록', () => {
    expect(readBids('{', '2026-12-09')).toEqual([]);
    expect(readBids(null, '2026-12-09')).toEqual([]);
  });
});

describe('bidError', () => {
  it('날짜를 확인한다', () => {
    expect(bidError('', '', '2026-12-09')).toBeTruthy();
    expect(bidError('', '2026-12-08', '2026-12-09')).toBe('이미 지난 날짜입니다.');
    expect(bidError('', '2026-12-09', '2026-12-09')).toBeNull();
    expect(bidError('', '2027-06-01', '2026-12-09')).toBeTruthy();
  });
  it('daysBetween', () => { expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1); });
});
