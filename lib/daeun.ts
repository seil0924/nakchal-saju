// lib/daeun.ts — 개인 대운(2026-12-08, 낙찰사주 2.0 기획서 8번). 브라우저에서도 돈다.
// 회사 대운(lib/hoesa)은 설립일만 보는 다른 계산이다. 여기는 사람의 대운이고 성별이 있어야 낸다.
//
// 규칙(학파 공통의 기본형):
//   방향: 양의 해에 태어난 남자와 음의 해에 태어난 여자는 순행, 그 반대는 역행. 해의 음양은 년간으로 본다.
//   시작: 순행은 태어난 순간부터 다음 절기(節, 열두 절)까지, 역행은 직전 절기까지의 날수를 잰다. 사흘이 한 해다.
//   기둥: 월주에서 시작해 순행은 육십갑자를 하나씩 앞으로, 역행은 뒤로. 한 기둥이 열 해다.
// 나이 세는 법(만 나이, 세는나이)과 반올림은 책마다 다르다. 그래서 '몇 살'보다 '몇 년 몇 월 무렵'을 앞에 적는다.
// 태어난 시각을 모르면 정오로 재므로 시작 시점이 두 달까지 어긋날 수 있다. 화면에 그렇게 적는다.
import { GAN, ZHI, GAN_EL, sunLong } from './manse-core';
import { GAN_KO, ZHI_KO, starOf, type Star } from './siksin';
import { YEAR_TEXT } from './fortune';

const YEAR_DAYS = 365.2422;

// jd 뒤(dir=1) 또는 앞(dir=-1)에서 가장 가까운 절기(태양 황경 315°+30°k)가 드는 순간.
export function nearestJeol(jd: number, dir: 1 | -1): number {
  const phase = (t: number) => (((sunLong(t) - 315) % 30) + 30) % 30;   // 절기 직후 0, 다음 절기 직전 30
  // 하루씩 가며 눈금을 넘는 구간을 찾고(절기 사이는 29~32일), 그 안에서 이분법으로 좁힌다.
  let a = jd, b = jd;
  for (let i = 0; i < 40; i++) {
    b = a + dir;
    const pa = phase(Math.min(a, b)), pb = phase(Math.max(a, b));
    if (pb < pa) break;   // 뒤쪽 값이 작아졌으면 그 사이에 눈금이 있다
    a = b;
  }
  let lo = Math.min(a, b), hi = Math.max(a, b);
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (phase(mid) < phase(lo)) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}

const kstYm = (jd: number) => { const d = new Date((jd - 2440587.5) * 86400000 + 9 * 3600000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 }; };

export type DaeunBlock = { from: { y: number; m: number }; age: number; gan: number; zhi: number; ganji: string; ganjiKo: string; star: Star; head: string };
export type Daeun = {
  forward: boolean;          // 순행인가
  days: number;              // 절기까지의 날수
  startYears: number;        // 태어나서 첫 대운까지 걸리는 해(날수 ÷ 3)
  su: number;                // 대운수: 날수 ÷ 3 을 반올림한 1~10. 다른 만세력이 흔히 적는 값이라 견줘 볼 수 있게 같이 낸다
  start: { y: number; m: number };
  jeol: { y: number; m: number; d: number };   // 기준이 된 절기가 든 날(한국 날짜)
  blocks: DaeunBlock[];      // 기본 여덟 기둥. 정해진 기간을 보는 상품은 그 기간까지 연장한다.
};

export type DaeunInput = { jd: number; yGan: number; mGan: number; mZhi: number; dGan: number; male: boolean };

export function daeunOf(i: DaeunInput, throughYear?:number): Daeun {
  const yangYear = i.yGan % 2 === 0;
  const forward = yangYear === i.male;
  const t = nearestJeol(i.jd, forward ? 1 : -1);
  const days = Math.abs(t - i.jd);
  const startYears = days / 3;
  const startJd = i.jd + startYears * YEAR_DAYS;
  let mi = 0;
  for (let k = 0; k < 60; k++) if (k % 10 === i.mGan && k % 12 === i.mZhi) { mi = k; break; }
  const meEl = GAN_EL[i.dGan], meYang = i.dGan % 2 === 0;
  // 조회 기간의 마지막 해까지 10년 단위로 연장한다. 교운 월은 기존과 같은 율리우스일 기준이다.
  let count=8;
  if (throughYear && Number.isInteger(throughYear) && throughYear<=2200) {
    while(kstYm(startJd + count*10*YEAR_DAYS).y<=throughYear) count++;
  }
  const blocks: DaeunBlock[] = Array.from({ length: count }, (_, k) => {
    const idx = (((mi + (forward ? k + 1 : -(k + 1))) % 60) + 60) % 60;
    const g = idx % 10, z = idx % 12;
    const star = starOf(meEl, meYang, GAN_EL[g], g % 2 === 0);
    return { from: kstYm(startJd + k * 10 * YEAR_DAYS), age: Math.floor(startYears + k * 10), gan: g, zhi: z, ganji: GAN[g] + ZHI[z], ganjiKo: GAN_KO[g] + ZHI_KO[z],
      star, head: YEAR_TEXT[star].head.replace(/ 해$/, ' 시기') };
  });
  const jd = new Date((t - 2440587.5) * 86400000 + 9 * 3600000);
  const su = Math.min(10, Math.max(1, Math.round(startYears)));
  return { forward, days, startYears, su, start: kstYm(startJd), jeol: { y: jd.getUTCFullYear(), m: jd.getUTCMonth() + 1, d: jd.getUTCDate() }, blocks };
}

// 지금(ymd)이 몇 번째 기둥인가. 첫 대운 전이면 -1.
export function currentBlock(d: Daeun, ymd: string): number {
  const y = +ymd.slice(0, 4), m = +ymd.slice(5, 7), now = y * 12 + m;
  let cur = -1;
  d.blocks.forEach((b, k) => { if (b.from.y * 12 + b.from.m <= now) cur = k; });
  return cur;
}
// 걸리는 해를 '3년 6개월'처럼.
export function spanText(years: number): string {
  const months = Math.round(years * 12), y = Math.floor(months / 12), m = months % 12;
  return y && m ? `${y}년 ${m}개월` : y ? `${y}년` : `${m}개월`;
}
