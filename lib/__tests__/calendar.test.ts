import { describe, expect, it } from 'vitest';
import { calDay, calMonth, termOn, isSonDay, inRange, shiftMonth, TERMS } from '../calendar';

describe('운세 달력', () => {
  it('한 달의 날 수와 첫 요일이 맞다', () => {
    const dec = calMonth(2026, 12);
    expect([dec.days.length, dec.lead, dec.days[0].dowKo]).toEqual([31, 2, '화']);   // 2026-12-01 은 화요일
    expect(calMonth(2028, 2).days.length).toBe(29);   // 윤년
    expect(calMonth(2027, 2).days.length).toBe(28);
  });
  it('일진은 이미 검증한 날과 같다', () => {
    expect(calDay(2000, 1, 1).ganji).toBe('戊午');
    expect(calDay(2026, 12, 8).ganjiKo).toBe('병진');
  });
  it('음력은 한국 기준이다. 2027년 설은 2월 7일이다', () => {
    expect(calDay(2027, 2, 7).lunar).toEqual({ m: 1, d: 1, leap: false });
    expect(calDay(2027, 2, 6).lunar.m).toBe(12);
    expect(calDay(2026, 2, 17).lunar).toEqual({ m: 1, d: 1, leap: false });   // 2026년 설
    expect(calDay(2027, 2, 7).holiday).toBeTruthy();
  });
  it('손 없는 날은 음력 끝자리 9와 0이다', () => {
    expect([8, 9, 10, 11, 19, 20, 21, 29, 30].map(isSonDay)).toEqual([false, true, true, false, true, true, false, true, true]);
    // 2027년 설(2월 7일)이 음력 1일이니 2월 15일은 9일, 16일은 10일, 17일은 11일
    expect([15, 16, 17].map(d => calDay(2027, 2, d).son)).toEqual([true, true, false]);
    for (const d of calMonth(2027, 3).days) expect(d.son).toBe(isSonDay(d.lunar.d));
  });
  it('절기가 드는 날을 짚는다', () => {
    expect(termOn(2026, 12, 22)).toBe('동지');
    expect(termOn(2027, 2, 4)).toBe('입춘');
    expect(termOn(2024, 2, 4)).toBe('입춘');
    expect(termOn(2024, 3, 5)).toBe('경칩');
    expect(termOn(2026, 12, 23)).toBeNull();
  });
  it('한 해에 절기는 스물넷이고 순서대로 한 번씩 든다', () => {
    const seen: string[] = [];
    for (let m = 1; m <= 12; m++) for (const d of calMonth(2027, m).days) if (d.term) seen.push(d.term);
    expect(seen).toHaveLength(24);
    expect(new Set(seen).size).toBe(24);
    expect(seen[0]).toBe('소한');
    expect([...TERMS].sort()).toEqual([...seen].sort());
  });
  it('다루는 달의 범위와 달 넘기기', () => {
    expect([inRange(2025, 12), inRange(2026, 1), inRange(2028, 12), inRange(2029, 1)]).toEqual([false, true, true, false]);
    expect(shiftMonth(2026, 12, 1)).toEqual({ y: 2027, m: 1 });
    expect(shiftMonth(2027, 1, -1)).toEqual({ y: 2026, m: 12 });
  });
});
