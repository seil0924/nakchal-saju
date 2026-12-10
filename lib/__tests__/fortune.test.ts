import { describe, expect, it } from 'vitest';
import { AREA_TEXT, UNDER_TEXT, DAY_TEXT, MONTH_TEXT, YEAR_TEXT, dayRead, daysFrom, dayPillar, branchTie, monthRead, yearRead, addDays } from '../fortune';
import { daySignal } from '../today-ilgan';
import { yearReading } from '../saeun-ilgan';
import { HIDDEN_STEMS } from '../saju-interpretation';
import { GAN, ZHI } from '../manse-core';

const STARS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'] as const;

describe('운세 문장', () => {
  it('열 가지 별마다 하루·한 달·한 해 문장이 모두 있다', () => {
    for (const s of STARS) {
      expect([s, DAY_TEXT[s].head.length > 4, DAY_TEXT[s].line.length > 20, DAY_TEXT[s].ask.endsWith('?')]).toEqual([s, true, true, true]);
      expect([s, MONTH_TEXT[s].head.endsWith('달'), MONTH_TEXT[s].line.length > 10]).toEqual([s, true, true]);
      expect([s, YEAR_TEXT[s].head.endsWith('해'), YEAR_TEXT[s].body.length > 60, YEAR_TEXT[s].ask.endsWith('?')]).toEqual([s, true, true, true]);
    }
  });
  it('같은 문장을 두 별에 돌려쓰지 않는다', () => {
    for (const t of [Object.values(DAY_TEXT).map(x => x.head), Object.values(DAY_TEXT).map(x => x.ask), Object.values(MONTH_TEXT).map(x => x.head), Object.values(YEAR_TEXT).map(x => x.head)])
      expect(new Set(t).size).toBe(10);
  });
  // 기획서 2·8·11번: 결과를 단정하지 않는다. 겁주지 않는다. 건강·투자·낙찰을 말하지 않는다.
  it('단정·공포·투자·건강·입찰 표현이 없다', () => {
    const all = [...Object.values(AREA_TEXT).flatMap(x => Object.values(x)), ...Object.values(UNDER_TEXT), ...Object.values(DAY_TEXT).flatMap(x => [x.head, x.line, x.ask]), ...Object.values(MONTH_TEXT).flatMap(x => [x.head, x.line]), ...Object.values(YEAR_TEXT).flatMap(x => [x.head, x.body, x.ask])].join('\n');
    const BAN = /반드시|틀림없|확실히|무조건|대박|횡재|망합|망하|파산|사고가|죽|이별|이혼|병이|질병|수술|주식|코인|투자|로또|당첨|낙찰|투찰|입찰|합격합|성공합니다|실패합니다|조심하세요|위험합니다|—/;
    expect(all.match(BAN)?.[0] ?? '').toBe('');
  });
});

describe('하루', () => {
  it('일진은 투찰 운세 화면과 같은 날 같은 간지다', () => {
    for (const ymd of ['2026-12-01', '2026-12-08', '2027-02-04', '2000-01-01']) {
      for (let me = 0; me < 10; me++) {
        const a = dayRead(me, ymd), b = daySignal(me, ymd);
        expect([ymd, me, a.ganji, a.star, a.label]).toEqual([ymd, me, b.ganji, b.star, b.label]);
      }
    }
  });
  it('2000년 1월 1일은 戊午일이다', () => {
    const p = dayPillar('2000-01-01');
    expect(GAN[p.gan] + ZHI[p.zhi]).toBe('戊午');
    expect(dayRead(0, '2000-01-01').ganjiKo).toBe('무오');
  });
  it('이레를 날짜 순서대로 낸다. 달과 해를 넘어가도 이어진다', () => {
    const w = daysFrom(8, '2026-12-28');
    expect(w.map(x => x.ymd)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(w[4].label).toBe('1월 1일(금)');
    expect(addDays('2024-02-28', 2)).toBe('2024-03-01');
  });
  it('내 일지와 그날 일지: 여섯 칸 떨어지면 충, 정해진 여섯 짝이면 합', () => {
    expect(branchTie(0, 6)?.kind).toBe('chung');    // 子午
    expect(branchTie(2, 8)?.kind).toBe('chung');    // 寅申
    expect(branchTie(0, 1)?.kind).toBe('hap');      // 子丑
    expect(branchTie(11, 2)?.kind).toBe('hap');     // 亥寅
    expect(branchTie(6, 7)?.kind).toBe('hap');      // 午未
    expect(branchTie(3, 3)?.kind).toBe('same');
    expect(branchTie(0, 4)).toBeNull();
    // 열두 지지마다 충은 하나, 합도 하나다.
    for (let z = 0; z < 12; z++) {
      expect(Array.from({ length: 12 }, (_, d) => branchTie(z, d)?.kind).filter(k => k === 'chung')).toHaveLength(1);
      expect(Array.from({ length: 12 }, (_, d) => branchTie(z, d)?.kind).filter(k => k === 'hap')).toHaveLength(1);
    }
  });
});

describe('조사', () => {
  it('지지 이름 뒤 조사가 받침에 맞는다', () => {
    // 축·인·진·신·술 은 받침이 있고, 자·묘·사·오·미·유·해 는 없다.
    expect(branchTie(1, 7)!.line).toContain('내 일지 축과 이날 일지 미가');
    expect(branchTie(7, 1)!.line).toContain('내 일지 미와 이날 일지 축이');
    expect(branchTie(2, 8, 'year')!.line).toContain('내 일지 인과 이 해의 지지 신이');
    expect(branchTie(0, 1)!.line).toContain('내 일지 자와 이날 일지 축이');
    const bad = /[축인진신술](와|가|는) |[자묘사오미유해](과|이|은) /;
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) for (const unit of ['day', 'year'] as const) {
      const x = branchTie(a, b, unit);
      if (x) expect([a, b, x.line.match(bad)?.[0] ?? '']).toEqual([a, b, '']);
    }
    // 해의 지지 뒤 은·는: 2027 미는, 2028 신은
    expect(yearRead(0, 2027).branchLine).toContain('해의 지지 미는');
    expect(yearRead(0, 2028).branchLine).toContain('해의 지지 신은');
  });
});

describe('한 달과 한 해', () => {
  it('오늘이 든 절기 달을 찾는다', () => {
    const m = monthRead(8, '2026-12-01')!;   // 해월(입동~대설 전)
    expect(m.ganji.endsWith('亥')).toBe(true);
    expect(m.head).toBe(MONTH_TEXT[m.star].head);
    expect(monthRead(8, '2027-01-20')!.ganji.endsWith('丑')).toBe(true);
  });
  it('2027년은 정미년이고 입춘에 시작한다. 달은 열둘이다', () => {
    for (let me = 0; me < 10; me++) {
      const y = yearRead(me, 2027);
      expect([y.ganji, y.ganjiKo, y.months.length]).toEqual(['丁未', '정미', 12]);
      expect(y.start).toMatch(/^2월 [34]일$/);
      // 천간의 별은 사업운 화면과 같다.
      expect(y.stemStar).toBe(yearReading(me, 2027).stemStar);
      expect(JSON.stringify(y)).not.toMatch(/undefined|NaN/);
    }
  });
  it('해의 지지 십성은 본기로 본다', () => {
    // 未 의 본기는 己(음 토). 壬(양 수) 일간에게 음 토는 정관이다.
    expect(yearRead(8, 2027).branchStar).toBe('정관');
    // 내가 적어 둔 본기 표가 지장간 표의 마지막 글자와 같은지 열두 지지 모두 확인한다.
    const MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
    expect(HIDDEN_STEMS.map(h => h.at(-1))).toEqual(MAIN);
  });
});
