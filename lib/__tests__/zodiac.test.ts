import { describe, expect, it } from 'vitest';
import { ANIMALS, ZODIAC_TEXT, tieOf, zodiacDay, zodiacYears, type Tie } from '../zodiac';
import { dayPillar } from '../fortune';

const TIES: Tie[] = ['same', 'hap', 'samhap', 'chung', 'bi', 'sik', 'jae', 'gwan', 'in'];

describe('띠별 문장', () => {
  it('아홉 가지 사이마다 주제, 풀이, 질문이 있고 서로 다르다', () => {
    for (const t of TIES) expect([t, ZODIAC_TEXT[t].head.endsWith('날'), ZODIAC_TEXT[t].line.length > 20, ZODIAC_TEXT[t].ask.endsWith('?')]).toEqual([t, true, true, true]);
    expect(new Set(TIES.map(t => ZODIAC_TEXT[t].head)).size).toBe(9);
    expect(new Set(TIES.map(t => ZODIAC_TEXT[t].ask)).size).toBe(9);
  });
  it('단정·공포·투자·건강·입찰 표현이 없다', () => {
    const all = TIES.flatMap(t => [ZODIAC_TEXT[t].head, ZODIAC_TEXT[t].line, ZODIAC_TEXT[t].ask]).join('\n');
    const BAN = /반드시|틀림없|확실히|무조건|대박|횡재|망합|망하|파산|사고가|죽|이별|이혼|병이|질병|수술|주식|코인|투자|로또|당첨|낙찰|투찰|입찰|합격합|성공합니다|실패합니다|조심하세요|위험합니다|—/;
    expect(all.match(BAN)?.[0] ?? '').toBe('');
  });
});

describe('띠와 그날 지지의 사이', () => {
  it('충은 여섯 칸 떨어진 자리다: 쥐와 오, 호랑이와 신', () => {
    expect(tieOf(0, 6)).toBe('chung');
    expect(tieOf(2, 8)).toBe('chung');
    expect(tieOf(8, 2)).toBe('chung');
  });
  it('육합 여섯 쌍: 자축, 인해, 묘술, 진유, 사신, 오미', () => {
    for (const [a, b] of [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]]) expect([a, b, tieOf(a, b), tieOf(b, a)]).toEqual([a, b, 'hap', 'hap']);
  });
  it('삼합 네 무리: 신자진, 해묘미, 인오술, 사유축', () => {
    for (const g of [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]])
      for (const a of g) for (const b of g) if (a !== b) expect([a, b, tieOf(a, b)]).toEqual([a, b, 'samhap']);
  });
  it('같은 글자는 same', () => { for (let i = 0; i < 12; i++) expect(tieOf(i, i)).toBe('same'); });
  it('나머지는 오행으로 읽는다: 쥐(수)와 인(목)은 내가 낳는 오행, 쥐(수)와 사(화)는 내가 다스리는 오행', () => {
    expect(tieOf(0, 2)).toBe('sik');
    expect(tieOf(0, 5)).toBe('jae');
    expect(tieOf(0, 7)).toBe('gwan');   // 미(토)가 수를 다스린다
    expect(tieOf(0, 9)).toBe('in');     // 유(금)가 수를 낳는다
    expect(tieOf(0, 11)).toBe('bi');    // 해(수)
  });
  it('어느 날이든 열두 띠가 모두 나오고 같은 글자 하나, 충 하나, 육합 하나, 삼합 둘이다', () => {
    for (const ymd of ['2026-12-08', '2027-01-01', '2027-02-04', '2000-01-01']) {
      const r = zodiacDay(ymd);
      const n = (t: Tie) => r.filter(x => x.tie === t).length;
      expect([ymd, r.length, n('same'), n('chung'), n('hap'), n('samhap')]).toEqual([ymd, 12, 1, 1, 1, 2]);
      expect(r[dayPillar(ymd).zhi].tie).toBe('same');
    }
  });
});

describe('띠가 되는 해', () => {
  it('2024년은 용띠, 1984년은 쥐띠, 2000년은 용띠', () => {
    expect(zodiacYears(4)).toContain(2024);
    expect(zodiacYears(0)).toContain(1984);
    expect(zodiacYears(4)).toContain(2000);
  });
  it('열두 띠가 1936~2025년을 빠짐없이 한 번씩 나눈다', () => {
    const all = ANIMALS.flatMap((_, i) => zodiacYears(i)).sort((a, b) => a - b);
    expect(all.length).toBe(90);
    expect(new Set(all).size).toBe(90);
  });
});
