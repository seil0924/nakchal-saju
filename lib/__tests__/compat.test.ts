import { describe, expect, it } from 'vitest';
import { compat, compatError, KINDS, TALK, STEM_TEXT, type Birth } from '../compat';

const B = (birth: string): Birth => ({ birth, cal: 'solar', leap: false });
// 1971-07-16 은 壬寅일(수·인), 2000-01-01 은 戊午일(토·오), 2024-02-10 은 甲辰일(목·진), 2000-01-08 은 乙丑일
import { ttiOf } from '../compat';
describe('띠로 본 사이', () => {
  it('쥐띠와 소띠는 육합, 쥐띠와 용띠는 삼합, 쥐띠와 말띠는 충, 쥐띠와 쥐띠는 같은 띠', () => {
    expect([ttiOf(0, 1).kind, ttiOf(0, 4).kind, ttiOf(0, 6).kind, ttiOf(0, 0).kind, ttiOf(0, 2).kind]).toEqual(['hap', 'samhap', 'chung', 'same', 'none']);
    expect(ttiOf(0, 6).line).toContain('쥐띠와 말띠');
    expect(ttiOf(3, 3).line).toContain('두 사람 모두 토끼띠');
  });
  it('입춘 전에 태어나면 앞 해의 띠로 본다: 1985년 1월 20일은 쥐띠, 1985년 3월 1일은 소띠', () => {
    const c = compat({ birth: '1985-01-20', cal: 'solar', leap: false }, { birth: '1985-03-01', cal: 'solar', leap: false }, 'friend')!;
    expect([c.tti.me, c.tti.you, c.tti.kind]).toEqual(['쥐', '소', 'hap']);
  });
});

describe('두 사람 궁합', () => {
  it('일간의 오행 관계를 내 쪽에서 본다. 자리를 바꾸면 거꾸로 나온다', () => {
    const a = compat(B('1971-07-16'), B('2000-01-01'), 'friend')!;   // 수 ← 토: 상대가 나를 다스린다
    expect([a.me.ilgan.slug, a.you.ilgan.slug, a.rel]).toEqual(['임수', '무토', 'gwan']);
    expect(compat(B('2000-01-01'), B('1971-07-16'), 'friend')!.rel).toBe('jae');
    const c = compat(B('1971-07-16'), B('2024-02-10'), 'friend')!;   // 수 → 목: 내가 살린다
    expect(c.rel).toBe('sik');
    expect(compat(B('2024-02-10'), B('1971-07-16'), 'friend')!.rel).toBe('in');
    expect(compat(B('1971-07-16'), B('1971-07-16'), 'friend')!.rel).toBe('bi');
  });
  it('세 기둥만 본다', () => {
    const a = compat(B('1971-07-16'), B('2000-01-01'), 'love')!;
    expect(a.me.pillars).toEqual(['辛亥', '乙未', '壬寅']);
    expect(a.me.dist.reduce((x, y) => x + y, 0)).toBe(6);
    expect(a.you.pillars[2]).toBe('戊午');
  });
  it('천간합은 다섯 칸 떨어진 짝이다', () => {
    // 甲(2024-02-10) 과 己: 2000-01-02 는 己未일
    const a = compat(B('2024-02-10'), B('2000-01-02'), 'love')!;
    expect(a.you.pillars[2]).toBe('己未');
    expect(a.ganHap).toContain('갑과 기는 천간합');
    expect(compat(B('2024-02-10'), B('2024-02-10'), 'love')!.ganHap).toBeNull();
    expect(compat(B('1971-07-16'), B('2000-01-01'), 'love')!.ganHap).toBeNull();
  });
  it('일지의 충·합·같음', () => {
    // 寅(1971-07-16) 과 申: 1971-07-22 는 戊申일
    const ch = compat(B('1971-07-16'), B('1971-07-22'), 'family')!;
    expect(ch.you.pillars[2]).toBe('戊申');
    expect(ch.branch?.kind).toBe('chung');
    expect(ch.branch?.line).toContain('내 일지 인과 상대 일지 신이');
    // 午(2000-01-01) 와 未(2000-01-02): 합
    expect(compat(B('2000-01-01'), B('2000-01-02'), 'family')!.branch?.kind).toBe('hap');
    expect(compat(B('1971-07-16'), B('1971-07-16'), 'family')!.branch?.kind).toBe('same');
  });
  it('채워 주는 오행은 한쪽에 없고 다른 쪽에 둘 이상일 때만 짚는다', () => {
    const a = compat(B('1971-07-16'), B('2000-01-01'), 'love')!;   // 내 화 0
    for (const e of a.take) { expect(a.me.dist[e]).toBe(0); expect(a.you.dist[e]).toBeGreaterThanOrEqual(2); }
    for (const e of a.give) { expect(a.you.dist[e]).toBe(0); expect(a.me.dist[e]).toBeGreaterThanOrEqual(2); }
  });
  it('관계 다섯 가지마다 질문이 셋씩 있고, 직장과 동업에는 주의 문구가 붙는다', () => {
    for (const k of KINDS) { expect(TALK[k.key]).toHaveLength(3); expect(TALK[k.key].every(q => q.endsWith('?'))).toBe(true); }
    expect(compat(B('1971-07-16'), B('2000-01-01'), 'work')!.note).toContain('평가');
    expect(compat(B('1971-07-16'), B('2000-01-01'), 'partner')!.note).toContain('계약서');
    expect(compat(B('1971-07-16'), B('2000-01-01'), 'love')!.note).toBeNull();
  });
  it('결과를 단정하는 말이 없다', () => {
    const all = [...Object.values(STEM_TEXT).flatMap(x => [x.head, x.body]), ...Object.values(TALK).flat()].join('\n');
    expect(all.match(/헤어|이별|이혼|결혼합|바람|반드시|무조건|천생연분|상극|최악|최고의|점수|%|—/)?.[0] ?? '').toBe('');
  });
  it('없는 날짜는 받지 않는다', () => {
    expect(compatError(B('1990-02-30'), B('2000-01-01'))).toContain('내 생년월일');
    expect(compatError(B('1971-07-16'), B(''))).toContain('상대 생년월일');
    expect(compat(B('1971-07-16'), B(''), 'love')).toBeNull();
  });
});
