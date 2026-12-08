// 만세력 경계 검증(2026-12-08, 기획서 5번·9번의 대표 검증 사례 매트릭스).
// 절기 시각은 한국천문연구원이 발표한 값(한국 표준시)이다. 우리 계산이 그 시각에서 15분 안에 갈리는지 본다.
import { describe, expect, it } from 'vitest';
import { GAN, ZHI, corePillars, resolveBirth, lunarToSolar, type Birthplace } from '../manse-core';
import { chartFromBirth } from '../engine';
import { chartFromInput } from '../preview';
import { ENGINE_VERSION, RULE_PROFILE, RULES } from '../rule-profile';

const yearOf = (date: string, time: string) => { const c = chartFromBirth(date, time); return GAN[c.yGan] + ZHI[c.yZhi]; };
const monthOf = (date: string, time: string) => { const c = chartFromBirth(date, time); return GAN[c.mGan] + ZHI[c.mZhi]; };
const dayOf = (date: string, time: string | null) => { const c = chartFromBirth(date, time); return GAN[c.dGan] + ZHI[c.dZhi]; };
const hourOf = (date: string, time: string) => { const c = chartFromBirth(date, time); return GAN[c.hGan!] + ZHI[c.hZhi!]; };
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// 그날 몇 시 몇 분에 값이 바뀌는지 1분씩 훑어 찾는다.
function switchMinute(date: string, read: (d: string, t: string) => string): number {
  const first = read(date, '00:35');   // 0시 30분 전은 진태양시로 전날이라 뺀다
  for (let m = 36; m < 1440; m++) if (read(date, hhmm(m)) !== first) return m;
  return -1;
}

describe('절입 직전·직후', () => {
  // [날짜, 발표된 절입 시각(KST), 읽을 기둥, 직전 값, 직후 값]
  const CASES: [string, string, 'year' | 'month', string, string][] = [
    ['2024-02-04', '17:27', 'year', '癸卯', '甲辰'],   // 2024년 입춘
    ['2023-02-04', '11:43', 'year', '壬寅', '癸卯'],   // 2023년 입춘
    ['2025-02-03', '23:10', 'year', '甲辰', '乙巳'],   // 2025년 입춘
    ['2000-02-04', '21:40', 'year', '己卯', '庚辰'],   // 2000년 입춘
    ['2024-03-05', '11:23', 'month', '丙寅', '丁卯'],  // 2024년 경칩
  ];
  for (const [date, at, which, before, after] of CASES) {
    it(`${date} ${at} 앞뒤로 ${which === 'year' ? '년주' : '월주'}가 ${before}에서 ${after}로 바뀐다`, () => {
      const read = which === 'year' ? yearOf : monthOf;
      const [h, m] = at.split(':').map(Number);
      const official = h * 60 + m;
      expect(read(date, hhmm(official - 60))).toBe(before);
      expect(read(date, hhmm(Math.min(official + 49, 1439)))).toBe(after);
      // 바뀌는 순간이 발표 시각에서 15분 안이다.
      expect(Math.abs(switchMinute(date, read) - official)).toBeLessThanOrEqual(15);
    });
  }
  it('입춘 당일이라도 시각을 모르면 정오로 본다', () => {
    const c = chartFromBirth('2024-02-04', null);   // 입춘 17:27 전의 정오
    expect(GAN[c.yGan] + ZHI[c.yZhi]).toBe('癸卯');
    expect(c.hGan).toBeNull();
  });
});

describe('양력과 음력', () => {
  it('같은 날을 양력으로 넣든 음력으로 넣든 같은 명식이 나온다', () => {
    // 2024년 설날: 음력 2024-01-01 = 양력 2024-02-10
    expect(lunarToSolar(2024, 1, 1)).toEqual({ y: 2024, m: 2, d: 10 });
    expect(chartFromBirth('2024-01-01', '10:00', 'lunar')).toEqual(chartFromBirth('2024-02-10', '10:00', 'solar'));
  });
  it('윤달은 평달과 다른 날이다', () => {
    // 2023년 음력 2월 1일은 양력 2월 20일, 윤2월 1일은 양력 3월 22일
    expect(lunarToSolar(2023, 2, 1, false)).toEqual({ y: 2023, m: 2, d: 20 });
    expect(lunarToSolar(2023, 2, 1, true)).toEqual({ y: 2023, m: 3, d: 22 });
    expect(dayOf('2023-02-20', null)).not.toBe(dayOf('2023-03-22', null));
  });
  it('윤달이 없는 달에 윤달을 고르면 평달과 같은 날로 계산한다', () => {
    expect(lunarToSolar(2024, 5, 1, true)).toEqual(lunarToSolar(2024, 5, 1, false));
  });
});

describe('밤 11시, 0시, 1시', () => {
  // 1971-07-16 은 壬寅일, 다음 날 17일은 癸卯일이다.
  it('밤 11시 40분은 야자시다. 일주는 그날, 시주는 다음 날 일간으로 세운다', () => {
    expect(dayOf('1971-07-16', '23:40')).toBe('壬寅');
    expect(hourOf('1971-07-16', '23:40')).toBe('壬子');   // 癸일의 자시는 壬子
  });
  it('0시 10분은 진태양시로 전날 밤 11시 40분이라 일주가 전날이다', () => {
    expect(dayOf('1971-07-17', '00:10')).toBe('壬寅');
    expect(hourOf('1971-07-17', '00:10')).toBe('壬子');
  });
  it('0시 40분은 그날 자시다', () => {
    expect(dayOf('1971-07-17', '00:40')).toBe('癸卯');
    expect(hourOf('1971-07-17', '00:40')).toBe('壬子');
  });
  it('1시 40분은 진태양시 1시 10분이라 축시다', () => {
    expect(hourOf('1971-07-17', '01:40')).toBe('癸丑');
  });
});

describe('태어난 시각을 모를 때', () => {
  it('시주를 비우고 나머지 세 기둥만 낸다', () => {
    const c = chartFromBirth('1971-07-16', null);
    expect([c.hGan, c.hZhi]).toEqual([null, null]);
    expect(GAN[c.dGan] + ZHI[c.dZhi]).toBe('壬寅');
    expect(c.dist.reduce((a, b) => a + b, 0)).toBe(6);
  });
});

describe('해외 출생', () => {
  const NY: Birthplace = { lng: -74.0, tz: 'America/New_York' };
  const yearAt = (time: string) => { const r = resolveBirth('2024-02-04', time, 'solar', false, NY); const c = corePillars(r.y, r.m, r.d, r.hf, r.yaja, r.jd); return GAN[c.yGan] + ZHI[c.yZhi]; };
  // 2024년 입춘은 세계시 2월 4일 08:27, 뉴욕 시각으로 03:27 이다.
  it('뉴욕에서 입춘 전에 태어나면 지난해 간지다', () => { expect(yearAt('02:00')).toBe('癸卯'); });
  it('뉴욕에서 입춘 뒤에 태어나면 새해 간지다', () => { expect(yearAt('05:00')).toBe('甲辰'); });
  it('같은 시계 시각이라도 서울과 뉴욕은 년주가 다를 수 있다', () => {
    // 2월 4일 05:00: 서울은 입춘(17:27) 전, 뉴욕은 입춘(03:27) 뒤
    expect(yearOf('2024-02-04', '05:00')).toBe('癸卯');
    expect(yearAt('05:00')).toBe('甲辰');
  });
});

describe('브라우저 계산과 서버 계산', () => {
  it('경계 사례에서도 같은 명식을 낸다', () => {
    for (const [d, t] of [['2024-02-04', '17:00'], ['2024-02-04', '18:00'], ['1971-07-17', '00:10'], ['1988-07-01', '23:30'], ['1955-06-01', '12:00']] as const) {
      const a = chartFromBirth(d, t), b = chartFromInput(d, t)!;
      expect([a.yGan, a.yZhi, a.mGan, a.mZhi, a.dGan, a.dZhi, a.hGan, a.hZhi]).toEqual([b.yGan, b.yZhi, b.mGan, b.mZhi, b.dGan, b.dZhi, b.hGan, b.hZhi]);
    }
  });
});

describe('규칙 버전', () => {
  it('계산 버전과 규칙 묶음 이름이 있다', () => {
    expect(ENGINE_VERSION).toMatch(/^\d{4}\.\d{1,2}\.\d+$/);
    expect(RULE_PROFILE).toMatch(/^[a-z0-9-]+$/);
  });
  it('년·월·일·시·시간대·대운·음력 규칙을 빠짐없이 적는다', () => {
    expect(RULES.map(r => r.key)).toEqual(['year', 'month', 'day', 'hour', 'tz', 'daeun', 'lunar']);
    for (const r of RULES) expect(r.rule.length).toBeGreaterThan(15);
  });
});
