import { describe, expect, it } from 'vitest';
import { manseView, manseError, EL_KO } from '../manse-view';
import { chartFromBirth } from '../engine';
import { GAN, ZHI } from '../manse-core';
import { ENGINE_VERSION, RULE_PROFILE } from '../rule-profile';

const four = (v: NonNullable<ReturnType<typeof manseView>>) => v.pillars.map(p => (p.stem ? p.stem.hanja + p.branch!.hanja : '—'));

describe('무료 만세력 화면 값', () => {
  it('시각을 알면 네 기둥, 모르면 세 기둥과 빈 시주', () => {
    const a = manseView({ birth: '1971-07-16', time: '09:20', cal: 'solar', leap: false })!;
    expect(four(a)).toEqual(['辛亥', '乙未', '壬寅', '甲辰']);
    expect(a.hourKnown).toBe(true);
    const b = manseView({ birth: '1971-07-16', time: null, cal: 'solar', leap: false })!;
    expect(four(b)).toEqual(['辛亥', '乙未', '壬寅', '—']);
    expect(b.pillars[3].stem).toBeNull();
    expect(b.shiftMin).toBeNull();
  });
  it('리포트 엔진과 같은 명식을 낸다', () => {
    for (const [d, t] of [['1955-02-24', '06:10'], ['1984-12-31', '23:40'], ['2001-06-06', null], ['1988-07-01', '14:00'], ['2024-02-04', '18:00']] as const) {
      const v = manseView({ birth: d, time: t, cal: 'solar', leap: false })!;
      const c = chartFromBirth(d, t);
      const want = [GAN[c.yGan] + ZHI[c.yZhi], GAN[c.mGan] + ZHI[c.mZhi], GAN[c.dGan] + ZHI[c.dZhi], c.hGan === null ? '—' : GAN[c.hGan] + ZHI[c.hZhi!]];
      expect([d, ...four(v)]).toEqual([d, ...want]);
    }
  });
  it('오행 글자 수의 합은 글자 수와 같고, 가장 많은 오행과 없는 오행을 짚는다', () => {
    const v = manseView({ birth: '1971-07-16', time: null, cal: 'solar', leap: false })!;   // 辛亥 乙未 壬寅
    expect(v.dist.reduce((a, b) => a + b, 0)).toBe(6);
    expect(v.dist).toEqual([2, 0, 1, 1, 2]);   // 목: 乙·寅, 토: 未, 금: 辛, 수: 亥·壬
    expect(v.most.map(i => EL_KO[i])).toEqual(['목', '수']);
    expect(v.none.map(i => EL_KO[i])).toEqual(['화']);
  });
  it('일간 칸의 십성은 일간이고, 지지 십성은 본기로 본다', () => {
    const v = manseView({ birth: '1971-07-16', time: null, cal: 'solar', leap: false })!;   // 일간 壬(양 수)
    expect(v.pillars[2].stem!.star).toBe('일간');
    expect(v.dayMaster.slug).toBe('임수');
    // 년지 亥 의 본기는 壬. 壬 일간에게 壬 은 비견이다. 글자 순서의 음양(亥=음)으로 보면 겁재가 되어 틀린다.
    expect(v.pillars[0].branch!.star).toBe('비견');
    expect(v.pillars[0].branch!.yang).toBe(true);
    // 년간 辛(음 금)은 壬 을 생하는 인성, 음양이 다르니 정인
    expect(v.pillars[0].stem!.star).toBe('정인');
    expect(v.pillars[0].hidden.map(h => h.hanja)).toEqual(['戊', '甲', '壬']);
  });
  it('한국 평시는 30분, 서머타임 기간은 1시간 30분을 뺀다', () => {
    const a = manseView({ birth: '1971-07-16', time: '09:20', cal: 'solar', leap: false })!;
    expect([a.shiftMin, a.dstMin, a.trueTime]).toEqual([-30, 0, '08:50']);
    const b = manseView({ birth: '1988-07-01', time: '14:00', cal: 'solar', leap: false })!;
    expect([b.shiftMin, b.dstMin, b.trueTime]).toEqual([-90, 60, '12:30']);
  });
  it('0시 10분은 진태양시로 전날이라고 알려 준다', () => {
    const v = manseView({ birth: '1971-07-17', time: '00:10', cal: 'solar', leap: false })!;
    expect(v.dayMoved).toBe(true);
    expect(v.yaja).toBe(true);
    expect(v.solar).toEqual({ y: 1971, m: 7, d: 17 });
  });
  it('시각을 모르는데 그날 절기가 들면 다른 쪽 년주·월주를 같이 낸다', () => {
    const v = manseView({ birth: '2024-02-04', time: null, cal: 'solar', leap: false })!;   // 입춘 17:27
    expect(four(v).slice(0, 2)).toEqual(['癸卯', '乙丑']);
    expect(v.alt).toEqual({ year: '甲辰', month: '丙寅' });
    expect(manseView({ birth: '2024-02-10', time: null, cal: 'solar', leap: false })!.alt).toBeNull();
    // 시각을 알면 갈리지 않는다.
    expect(manseView({ birth: '2024-02-04', time: '18:00', cal: 'solar', leap: false })!.alt).toBeNull();
  });
  it('음력 입력은 양력으로 바꾼 날을 알려 주고, 한국 음력과 어긋나는 달은 경고한다', () => {
    const a = manseView({ birth: '2024-01-01', time: null, cal: 'lunar', leap: false })!;
    expect(a.solar).toEqual({ y: 2024, m: 2, d: 10 });
    expect(a.lunarWarn).toBe(false);
    // 1997년 음력 1월은 한국 설(2월 8일)과 중국 표(2월 7일)가 하루 다르다.
    expect(manseView({ birth: '1997-01-10', time: null, cal: 'lunar', leap: false })!.lunarWarn).toBe(true);
    expect(manseView({ birth: '1997-01-10', time: null, cal: 'solar', leap: false })!.lunarWarn).toBe(false);
  });
  it('해외 출생은 그곳 시간대로 절기를 잰다', () => {
    const ny = { lng: -74.0, tz: 'America/New_York' };
    expect(four(manseView({ birth: '2024-02-04', time: '05:00', cal: 'solar', leap: false, place: ny })!)[0]).toBe('甲辰');
    expect(four(manseView({ birth: '2024-02-04', time: '05:00', cal: 'solar', leap: false })!)[0]).toBe('癸卯');
  });
  it('계산 버전과 규칙 이름을 같이 낸다', () => {
    const v = manseView({ birth: '1971-07-16', time: null, cal: 'solar', leap: false })!;
    expect([v.engine, v.profile]).toEqual([ENGINE_VERSION, RULE_PROFILE]);
  });
  it('없는 날짜와 틀린 시각은 값을 내지 않는다', () => {
    expect(manseView({ birth: '1990-02-30', time: null, cal: 'solar', leap: false })).toBeNull();
    expect(manseError({ birth: '1971-07-16', time: '25:00', cal: 'solar', leap: false })).not.toBe('');
    expect(manseError({ birth: '1971-07-16', time: null, cal: 'solar', leap: false })).toBe('');
  });
  it('1930년부터 2026년까지 어느 날을 넣어도 값이 빠짐없이 나온다', () => {
    for (let y = 1930; y <= 2026; y += 3) for (const md of ['01-01', '02-04', '06-30', '12-31']) for (const t of [null, '00:10', '23:50'] as const) {
      const v = manseView({ birth: `${y}-${md}`, time: t, cal: 'solar', leap: false })!;
      expect(JSON.stringify(v)).not.toMatch(/undefined|NaN/);
      expect(v.dist.reduce((a, b) => a + b, 0)).toBe(t ? 8 : 6);
      expect(v.groups.reduce((a, b) => a + b, 0)).toBe(t ? 7 : 5);
    }
  });
});
