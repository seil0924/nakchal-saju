// lib/calendar.ts — 운세 달력 한 달 치(2026-12-08, 낙찰사주 2.0 기획서 14번).
// 날마다 한국 음력 날짜, 일진, 절기, 공휴일, 손 없는 날을 붙인다. 브라우저에서도 돈다.
// 손 없는 날: 음력 날짜의 끝자리가 9와 0인 날(9·10·19·20·29·30일). 전통 풍습이며 좋은 결과를 뜻하지 않는다.
// 음력은 한국 기준(lib/lunar-kr)이다. 중국 표를 쓰면 하루 어긋나는 달이 있다(2027년 1월 등).
import { GAN, ZHI, jdn, sunLong } from './manse-core';
import { GAN_KO, ZHI_KO } from './siksin';
import { solarToLunarKR } from './lunar-kr';
import { holidayOn } from './holidays-kr';

// 태양 황경 0°(춘분)부터 15°씩.
export const TERMS = ['춘분', '청명', '곡우', '입하', '소만', '망종', '하지', '소서', '대서', '입추', '처서', '백로',
  '추분', '한로', '상강', '입동', '소설', '대설', '동지', '소한', '대한', '입춘', '우수', '경칩'] as const;
const DOW = ['일', '월', '화', '수', '목', '금', '토'] as const;
const p2 = (n: number) => String(n).padStart(2, '0');

export type CalDay = {
  ymd: string; d: number; dow: number; dowKo: string;
  lunar: { m: number; d: number; leap: boolean };
  ganji: string; ganjiKo: string;
  son: boolean;              // 손 없는 날
  term: string | null;       // 그날 드는 절기
  holiday: string | null;
};

// 그날 한국 시각 0시부터 24시 사이에 드는 절기. 태양 황경이 15° 눈금을 넘는지 본다.
export function termOn(y: number, m: number, d: number): string | null {
  const start = jdn(y, m, d) - 0.5 - 9 / 24;   // 한국 0시의 율리우스일(UT)
  const a = Math.floor(sunLong(start) / 15), b = Math.floor(sunLong(start + 1) / 15);
  return a === b ? null : TERMS[b % 24];
}
export const isSonDay = (lunarDay: number) => lunarDay % 10 === 9 || lunarDay % 10 === 0;

export function calDay(y: number, m: number, d: number): CalDay {
  const dt = new Date(Date.UTC(y, m - 1, d));
  const i = ((jdn(y, m, d) + 49) % 60 + 60) % 60;
  const lu = solarToLunarKR(y, m, d);
  const ymd = `${y}-${p2(m)}-${p2(d)}`;
  return {
    ymd, d, dow: dt.getUTCDay(), dowKo: DOW[dt.getUTCDay()],
    lunar: { m: lu.m, d: lu.d, leap: lu.leap },
    ganji: GAN[i % 10] + ZHI[i % 12], ganjiKo: GAN_KO[i % 10] + ZHI_KO[i % 12],
    son: isSonDay(lu.d), term: termOn(y, m, d), holiday: holidayOn(ymd)?.name ?? null,
  };
}

export type CalMonth = { year: number; month: number; lead: number; days: CalDay[] };
// lead: 1일 앞에 비워 둘 칸 수(일요일 시작).
export function calMonth(year: number, month: number): CalMonth {
  const n = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days = Array.from({ length: n }, (_, k) => calDay(year, month, k + 1));
  return { year, month, lead: days[0].dow, days };
}

// 달력이 다루는 범위. 한국 음력 보정과 공휴일 자료가 확인된 구간으로 잡는다.
export const CAL_FROM = { y: 2026, m: 1 }, CAL_TO = { y: 2028, m: 12 };
export const inRange = (y: number, m: number) => (y > CAL_FROM.y || (y === CAL_FROM.y && m >= CAL_FROM.m)) && (y < CAL_TO.y || (y === CAL_TO.y && m <= CAL_TO.m));
export function shiftMonth(y: number, m: number, k: number) { const t = y * 12 + (m - 1) + k; return { y: Math.floor(t / 12), m: (t % 12) + 1 }; }
export const lunarText = (l: CalDay['lunar']) => `음력 ${l.leap ? '윤' : ''}${l.m}월 ${l.d}일`;
