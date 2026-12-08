import { describe, expect, it } from 'vitest';
import { daeunOf, nearestJeol, currentBlock, spanText } from '../daeun';
import { resolveBirth, corePillars, GAN, ZHI } from '../manse-core';

const input = (date: string, time: string | null, male: boolean) => {
  const r = resolveBirth(date, time);
  const c = corePillars(r.y, r.m, r.d, r.hf, r.yaja, r.jd);
  return { c, d: daeunOf({ jd: r.jd, yGan: c.yGan, mGan: c.mGan, mZhi: c.mZhi, dGan: c.dGan, male }) };
};
const kst = (jd: number) => new Date((jd - 2440587.5) * 86400000 + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');

describe('절기 찾기', () => {
  it('2024년 2월 10일 뒤의 절기는 경칩(3월 5일 11:23), 앞의 절기는 입춘(2월 4일 17:27)이다', () => {
    const jd = resolveBirth('2024-02-10', '12:00').jd;
    const next = kst(nearestJeol(jd, 1)), prev = kst(nearestJeol(jd, -1));
    expect(next.slice(0, 10)).toBe('2024-03-05');
    expect(prev.slice(0, 10)).toBe('2024-02-04');
    // 발표 시각에서 15분 안
    const min = (s: string) => +s.slice(11, 13) * 60 + +s.slice(14, 16);
    expect(Math.abs(min(next) - (11 * 60 + 23))).toBeLessThanOrEqual(15);
    expect(Math.abs(min(prev) - (17 * 60 + 27))).toBeLessThanOrEqual(15);
  });
  it('절기 사이는 29일에서 32일이다', () => {
    for (const d of ['1955-06-15', '1971-07-16', '1988-12-30', '2000-01-01', '2024-08-08']) {
      const jd = resolveBirth(d, '12:00').jd;
      const gap = nearestJeol(jd, 1) - nearestJeol(jd, -1);
      expect([d, gap > 29 && gap < 32]).toEqual([d, true]);
    }
  });
});

describe('대운', () => {
  it('양의 해 남자와 음의 해 여자는 순행, 그 반대는 역행이다', () => {
    // 2024년은 甲辰(양), 2023년은 癸卯(음)
    expect(input('2024-06-01', '12:00', true).d.forward).toBe(true);
    expect(input('2024-06-01', '12:00', false).d.forward).toBe(false);
    expect(input('2023-06-01', '12:00', true).d.forward).toBe(false);
    expect(input('2023-06-01', '12:00', false).d.forward).toBe(true);
  });
  it('입춘 전에 태어나면 지난해의 음양으로 방향을 정한다', () => {
    // 2024년 1월 10일은 아직 癸卯년(음)이다. 남자는 역행.
    const x = input('2024-01-10', '12:00', true);
    expect(GAN[x.c.yGan] + ZHI[x.c.yZhi]).toBe('癸卯');
    expect(x.d.forward).toBe(false);
  });
  it('사흘이 한 해다: 2024년 2월 10일 정오생 남자는 경칩까지 24일, 여덟 해 뒤에 시작한다', () => {
    const { d } = input('2024-02-10', '12:00', true);
    expect(d.days).toBeGreaterThan(23.9); expect(d.days).toBeLessThan(24.1);
    expect(Math.round(d.startYears * 10) / 10).toBe(8);
    expect(d.jeol).toEqual({ y: 2024, m: 3, d: 5 });
    expect(d.start.y).toBe(2032);
  });
  it('대운수는 걸리는 해를 반올림한 1에서 10 사이 값이다', () => {
    expect(input('2024-02-10', '12:00', true).d.su).toBe(8);     // 24일 ÷ 3
    expect(input('2024-02-10', '12:00', false).d.su).toBe(2);    // 5.8일 ÷ 3 = 1.9
    expect(input('1971-07-16', '12:00', true).d.su).toBe(3);     // 소서까지 8.3일 ÷ 3 = 2.8
    expect(input('2024-02-04', '18:00', true).d.su).toBe(10);    // 입춘 직후 순행: 서른 날 가까이
    expect(input('2024-02-04', '18:00', false).d.su).toBe(1);    // 입춘 직후 역행: 0 에 가까워도 1
  });
  it('같은 날 여자는 입춘까지 거슬러 5.8일, 두 해가 안 돼 시작한다', () => {
    const { d } = input('2024-02-10', '12:00', false);
    expect(d.days).toBeGreaterThan(5.7); expect(d.days).toBeLessThan(5.9);
    expect(d.jeol).toEqual({ y: 2024, m: 2, d: 4 });
    expect([d.start.y, d.blocks[0].age]).toEqual([2026, 1]);
  });
  it('기둥은 월주에서 순행은 하나씩 앞으로, 역행은 뒤로 간다', () => {
    // 2024-02-10 의 월주는 丙寅
    const f = input('2024-02-10', '12:00', true), b = input('2024-02-10', '12:00', false);
    expect(GAN[f.c.mGan] + ZHI[f.c.mZhi]).toBe('丙寅');
    expect(f.d.blocks.slice(0, 3).map(x => x.ganji)).toEqual(['丁卯', '戊辰', '己巳']);
    expect(b.d.blocks.slice(0, 3).map(x => x.ganji)).toEqual(['乙丑', '甲子', '癸亥']);
    expect(f.d.blocks).toHaveLength(8);
  });
  it('기둥은 열 해 간격이고 문장이 빠짐없이 붙는다', () => {
    const { d } = input('1971-07-16', '09:20', true);
    for (let k = 1; k < 8; k++) {
      const gap = (d.blocks[k].from.y * 12 + d.blocks[k].from.m) - (d.blocks[k - 1].from.y * 12 + d.blocks[k - 1].from.m);
      expect(Math.abs(gap - 120)).toBeLessThanOrEqual(1);
      expect(d.blocks[k].age - d.blocks[k - 1].age).toBe(10);
    }
    expect(d.blocks.every(b => b.head.endsWith('시기') && b.ganjiKo.length === 2)).toBe(true);
    expect(JSON.stringify(d)).not.toMatch(/undefined|NaN/);
  });
  it('지금이 몇 번째 기둥인지 찾는다', () => {
    const { d } = input('1971-07-16', '09:20', true);
    const k = currentBlock(d, '2026-12-08');
    expect(k).toBeGreaterThanOrEqual(4);
    expect(d.blocks[k].from.y).toBeLessThanOrEqual(2026);
    expect(currentBlock(d, '1971-08-01')).toBe(-1);
  });
  it('걸리는 해를 연과 개월로 적는다', () => {
    expect([spanText(3.5), spanText(8), spanText(0.25), spanText(1.99)]).toEqual(['3년 6개월', '8년', '3개월', '2년']);
  });
});
