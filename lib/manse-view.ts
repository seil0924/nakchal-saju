// lib/manse-view.ts — 무료 만세력(/manse) 화면이 보여 줄 값을 한 번에 만든다(2026-12-08, 기획서 5·6번).
// 계산은 lib/manse-core 그대로다. 여기서는 화면용 이름·십성·지장간·근거를 붙인다.
// 브라우저에서 돈다. 서버로 생년월일을 보내지 않는다.
import { GAN, ZHI, GAN_EL, ZHI_EL, KOREA, corePillars, resolveBirth, lunarToSolar, solarShiftMin, dstShiftMin, type Birthplace } from './manse-core';
import { GAN_KO, ZHI_KO, starOf, type Star } from './siksin';
import { HIDDEN_STEMS, interpretChart, type Interpretation } from './saju-interpretation';
import { ILGAN, type Ilgan } from './ilgan';
import { krShift } from './lunar-kr';
import { birthDateError, validBirthTime, type Calendar } from './reading-input';
import { ENGINE_VERSION, RULE_PROFILE } from './rule-profile';
import { daeunOf, type Daeun } from './daeun';

export const EL_KO = ['목', '화', '토', '금', '수'] as const;
export const EL_HANJA = ['木', '火', '土', '金', '水'] as const;
export const GROUP_KO = ['비겁', '식상', '재성', '관성', '인성'] as const;
// 십성 다섯 갈래가 무엇을 가리키는지 한 줄. 좋다 나쁘다가 아니라 무엇에 관한 자리인지만 적는다.
export const GROUP_HINT = ['나와 같은 기운', '내가 내놓는 것', '내가 다루는 것', '나를 다잡는 것', '나를 받치는 것'] as const;

// gender: 대운의 방향을 정하는 데만 쓴다. 고르지 않으면 대운을 내지 않는다.
export type ManseInput = { birth: string; time: string | null; cal: Calendar; leap: boolean; place?: Birthplace; gender?: 'M' | 'F' | null };
export type Cell = { hanja: string; ko: string; el: number; yang: boolean; star: Star | '일간' };
export type Hidden = { hanja: string; ko: string; star: Star };
export type Pillar = { key: 'year' | 'month' | 'day' | 'hour'; label: string; stem: Cell | null; branch: Cell | null; hidden: Hidden[] };
export type Alt = { year: string; month: string };

export type ManseView = {
  pillars: Pillar[];                 // 년·월·일·시 순서. 시각을 모르면 시주 칸은 stem·branch 가 null
  hourKnown: boolean;
  dayMaster: Ilgan; dayMasterYang: boolean;
  dist: number[];                    // 오행별 글자 수(겉으로 드러난 여섯 또는 여덟 글자만)
  most: number[]; none: number[];    // 가장 많은 오행, 하나도 없는 오행
  groups: number[];                  // 십성 다섯 갈래 자리 수(일간 제외, 지지는 본기)
  interp: Interpretation;
  solar: { y: number; m: number; d: number };   // 계산에 쓴 양력 날짜(음력 입력이면 바꾼 날)
  shiftMin: number | null;           // 진태양시 보정(분). 시각을 모르면 null
  dstMin: number;                    // 그날 서머타임으로 당겨진 분
  trueTime: string | null;           // 진태양시 HH:MM
  yaja: boolean;                     // 야자시(밤 11시~자정)
  dayMoved: boolean;                 // 진태양시로 고치니 날짜가 전날·다음 날로 넘어갔는가
  alt: Alt | null;                   // 시각을 모르는데 그날 절기가 들어 년주·월주가 갈릴 때의 다른 쪽
  lunarWarn: boolean;                // 음력 입력이고, 그 달이 한국 음력과 하루 어긋나는 달
  daeun: Daeun | null;               // 성별을 골랐을 때만
  engine: string; profile: string;
};

const cell = (kind: 'gan' | 'zhi', i: number, star: Star | '일간'): Cell => kind === 'gan'
  ? { hanja: GAN[i], ko: GAN_KO[i], el: GAN_EL[i], yang: i % 2 === 0, star }
  // 지지의 음양은 본기(지장간 마지막 글자)를 따른다. 子·午·巳·亥 는 글자 순서의 음양과 반대다.
  : { hanja: ZHI[i], ko: ZHI_KO[i], el: ZHI_EL[i], yang: HIDDEN_STEMS[i].at(-1)! % 2 === 0, star };

const pair = (g: number, z: number) => GAN[g] + ZHI[z];
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(Math.round(min) % 60).padStart(2, '0')}`;

export function manseError(i: ManseInput): string {
  const e = birthDateError(i.birth, i.cal, i.leap);
  if (e) return e;
  if (i.time !== null && !validBirthTime(i.time)) return '태어난 시각을 다시 골라 주세요.';
  return '';
}

export function manseView(input: ManseInput): ManseView | null {
  if (manseError(input)) return null;
  const place = input.place ?? KOREA;
  const r = resolveBirth(input.birth, input.time, input.cal, input.leap, place);
  const c = corePillars(r.y, r.m, r.d, r.hf, r.yaja, r.jd);
  const meEl = GAN_EL[c.dGan], meYang = c.dGan % 2 === 0;
  const star = (g: number): Star => starOf(meEl, meYang, GAN_EL[g], g % 2 === 0);
  const hourKnown = c.hGan !== null && c.hZhi !== null;

  const mk = (key: Pillar['key'], label: string, g: number | null, z: number | null): Pillar => {
    if (g === null || z === null) return { key, label, stem: null, branch: null, hidden: [] };
    return {
      key, label,
      stem: cell('gan', g, key === 'day' ? '일간' : star(g)),
      branch: cell('zhi', z, star(HIDDEN_STEMS[z].at(-1)!)),
      hidden: HIDDEN_STEMS[z].map(h => ({ hanja: GAN[h], ko: GAN_KO[h], star: star(h) })),
    };
  };
  const pillars = [mk('year', '년주', c.yGan, c.yZhi), mk('month', '월주', c.mGan, c.mZhi), mk('day', '일주', c.dGan, c.dZhi), mk('hour', '시주', c.hGan, c.hZhi)];

  const dist = [0, 0, 0, 0, 0];
  for (const p of pillars) { if (p.stem) dist[p.stem.el]++; if (p.branch) dist[p.branch.el]++; }
  const max = Math.max(...dist);
  const most = dist.flatMap((n, i) => (n === max ? [i] : []));
  const none = dist.flatMap((n, i) => (n === 0 ? [i] : []));
  const interp = interpretChart({ ...c, dist });

  // 계산에 쓴 양력 날짜는 진태양시로 날짜를 옮기기 전의 달력 날짜다.
  const [by, bm, bd] = input.birth.split('-').map(Number);
  const solar = input.cal === 'lunar' ? lunarToSolar(by, bm, bd, input.leap) : { y: by, m: bm, d: bd };
  let shiftMin: number | null = null, dstMin = 0, trueTime: string | null = null;
  if (input.time) {
    const [hh, mi] = input.time.split(':').map(Number);
    shiftMin = solarShiftMin(place, solar.y, solar.m, solar.d, hh, mi);
    dstMin = dstShiftMin(place, solar.y, solar.m, solar.d, hh, mi);
    trueTime = hhmm((((r.hf ?? 0) * 60) % 1440 + 1440) % 1440);
  }
  const dayMoved = r.y !== solar.y || r.m !== solar.m || r.d !== solar.d;

  // 시각을 모르는데 그날 절기가 들면, 이른 시각과 늦은 시각의 년주·월주가 다르다. 다른 쪽을 같이 보여 준다.
  let alt: Alt | null = null;
  if (!input.time) {
    const iso = `${solar.y}-${String(solar.m).padStart(2, '0')}-${String(solar.d).padStart(2, '0')}`;
    const at = (t: string) => { const x = resolveBirth(iso, t, 'solar', false, place); return corePillars(x.y, x.m, x.d, x.hf, x.yaja, x.jd); };
    const early = at('00:40'), late = at('22:50');
    const mine = pair(c.yGan, c.yZhi) + pair(c.mGan, c.mZhi);
    const other = [early, late].find(o => pair(o.yGan, o.yZhi) + pair(o.mGan, o.mZhi) !== mine);
    if (other) alt = { year: pair(other.yGan, other.yZhi), month: pair(other.mGan, other.mZhi) };
  }

  // 음력 표는 중국 표준시 기준이다. 합삭이 한국 0~1시에 든 달은 한국 음력과 하루 다르다(lib/lunar-kr).
  let lunarWarn = false;
  if (input.cal === 'lunar') { const first = lunarToSolar(by, bm, 1, input.leap); lunarWarn = krShift(first.y, first.m, first.d) !== 0; }

  const daeun = input.gender === 'M' || input.gender === 'F' ? daeunOf({ jd: r.jd, yGan: c.yGan, mGan: c.mGan, mZhi: c.mZhi, dGan: c.dGan, male: input.gender === 'M' }) : null;
  return {
    daeun, pillars, hourKnown, dayMaster: ILGAN[c.dGan], dayMasterYang: meYang, dist, most, none, groups: interp.counts, interp,
    solar, shiftMin, dstMin, trueTime, yaja: r.yaja, dayMoved, alt, lunarWarn, engine: ENGINE_VERSION, profile: RULE_PROFILE,
  };
}
