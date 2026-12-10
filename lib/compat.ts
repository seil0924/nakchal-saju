// lib/compat.ts — 두 사람의 궁합(2026-12-08, 낙찰사주 2.0 기획서 15번). 브라우저에서 돈다.
// 협정·궁합 사주(유료 리포트)는 사업 상대를 보는 다른 풀이다. 여기는 누구와의 관계든 보는 무료 도구다.
// 지킬 것:
//   점수를 내지 않는다. 숫자 하나로 줄이면 실제 확률처럼 읽힌다.
//   상대의 마음, 헤어짐, 결혼, 채용 같은 결과를 말하지 않는다. 닮은 점, 다른 점, 함께 이야기할 질문까지만 적는다.
//   태어난 시각은 받지 않는다. 일간, 일지, 겉으로 드러난 여섯 글자의 오행만 본다. 화면에 그렇게 적는다.
import { GAN, ZHI, GAN_EL, ZHI_EL, corePillars, resolveBirth, relation } from './manse-core';
import { GAN_KO, ZHI_KO } from './siksin';
import { ILGAN, type Ilgan } from './ilgan';
import { ANIMALS, tieOf } from './zodiac';
import { josa } from './josa';
import { birthDateError, type Calendar } from './reading-input';

export const EL_KO = ['목', '화', '토', '금', '수'] as const;
export type Kind = 'love' | 'friend' | 'family' | 'work' | 'partner';
export const KINDS: { key: Kind; label: string }[] = [
  { key: 'love', label: '연인·부부' }, { key: 'friend', label: '친구' }, { key: 'family', label: '가족' }, { key: 'work', label: '직장' }, { key: 'partner', label: '동업' },
];

export type Birth = { birth: string; cal: Calendar; leap: boolean };
export type Side = { ilgan: Ilgan; pillars: string[]; pillarsKo: string[]; dGan: number; dZhi: number; yZhi: number; dist: number[] };

function side(b: Birth): Side {
  const r = resolveBirth(b.birth, null, b.cal, b.leap);
  const c = corePillars(r.y, r.m, r.d, r.hf, r.yaja, r.jd);
  const gz: [number, number][] = [[c.yGan, c.yZhi], [c.mGan, c.mZhi], [c.dGan, c.dZhi]];
  const dist = [0, 0, 0, 0, 0];
  for (const [g, z] of gz) { dist[GAN_EL[g]]++; dist[ZHI_EL[z]]++; }
  return { ilgan: ILGAN[c.dGan], pillars: gz.map(([g, z]) => GAN[g] + ZHI[z]), pillarsKo: gz.map(([g, z]) => GAN_KO[g] + ZHI_KO[z]), dGan: c.dGan, dZhi: c.dZhi, yZhi: c.yZhi, dist };
}

type Rel = 'bi' | 'sik' | 'in' | 'jae' | 'gwan';
// 내 일간에서 본 상대 일간. head: 한 줄, body: 닮은 점과 다른 점.
const STEM: Record<Rel, { head: string; body: string }> = {
  bi: { head: '같은 오행끼리 만난 사이', body: '두 사람의 일간이 같은 오행입니다. 생각하는 방식이 닮아 말이 빨리 통한다고 읽습니다. 같은 것을 원할 때는 서로 물러서기 어려울 수 있습니다.' },
  sik: { head: '내가 상대를 살리는 사이', body: '내 일간이 상대 일간을 낳는 오행입니다. 내가 먼저 주고 챙기는 쪽이 되기 쉽다고 읽습니다. 주는 만큼 지치지 않는지 스스로 살피면 좋습니다.' },
  in: { head: '상대가 나를 살리는 사이', body: '상대 일간이 내 일간을 낳는 오행입니다. 내가 받고 기대는 쪽이 되기 쉽다고 읽습니다. 받은 것을 말로 알아주면 관계가 오래 편합니다.' },
  jae: { head: '내가 이끄는 쪽이 되기 쉬운 사이', body: '내 일간이 상대 일간을 다스리는 오행입니다. 내가 정하고 이끄는 쪽이 되기 쉽다고 읽습니다. 상대는 자기 뜻을 말할 틈이 적다고 느낄 수 있습니다.' },
  gwan: { head: '상대가 이끄는 쪽이 되기 쉬운 사이', body: '상대 일간이 내 일간을 다스리는 오행입니다. 상대가 정하고 이끄는 쪽이 되기 쉽다고 읽습니다. 내 뜻을 미루지 않고 말하는 연습이 도움이 됩니다.' },
};
const HAP6: [number, number][] = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];

// 관계마다 함께 이야기해 볼 질문. 답을 정해 주지 않는다.
export const TALK: Record<Kind, string[]> = {
  love: ['서로 쉬는 방식이 어떻게 다른가요?', '돈을 쓰는 기준에서 꼭 맞추고 싶은 한 가지는 무엇인가요?', '다툰 뒤에 먼저 말을 거는 사람은 누구이고, 그게 괜찮은가요?'],
  friend: ['서로에게 편하게 부탁할 수 있는 일은 어디까지인가요?', '연락이 뜸해질 때 서운함을 어떻게 말하나요?', '둘이 함께할 때 가장 즐거운 일은 무엇인가요?'],
  family: ['서로 다르게 살아온 습관 가운데 그대로 두어도 되는 것은 무엇인가요?', '도움을 줄 때 상대가 먼저 청했는지 살피고 있나요?', '세대가 달라 생기는 차이를 무엇으로 받아들이고 있나요?'],
  work: ['맡은 일의 범위와 결정할 사람을 말로 정해 두었나요?', '급할 때 서로 어떤 방식으로 알려 주기를 바라나요?', '의견이 갈릴 때 무엇을 기준으로 정하나요?'],
  partner: ['역할과 몫을 글로 적어 두었나요?', '돈이 들어오고 나가는 것을 둘 다 볼 수 있나요?', '그만두게 될 때의 절차를 미리 이야기했나요?'],
};
export const KIND_NOTE: Partial<Record<Kind, string>> = {
  work: '사람을 뽑거나 평가하는 근거로 쓰지 마세요.',
  partner: '동업은 계약서와 재무 검토가 먼저입니다. 이 풀이는 대화의 실마리로만 쓰세요.',
};

export type Compat = {
  me: Side; you: Side; rel: Rel; stem: { head: string; body: string };
  ganHap: string | null;      // 천간합
  tti: { me: string; you: string; kind: TtiKind; line: string };   // 띠(년주의 지지)로 본 사이
  branch: { kind: 'chung' | 'hap' | 'same'; line: string } | null;
  branchEl: string;           // 일지가 합도 충도 아닐 때 오행으로 읽은 한 줄
  give: number[]; take: number[];   // 내가 채워 줄 수 있는 오행, 상대가 채워 줄 수 있는 오행
  talk: string[]; note: string | null;
};

// 합도 충도 아닌 두 지지는 오행으로 읽는다. "표시가 없다"로 끝내면 읽을 것이 없다(2026-12-10).
export function zhiElLine(x: number, y: number): string {
  const k = ((ZHI_EL[y] - ZHI_EL[x]) % 5 + 5) % 5;
  return ['오행으로는 같은 기운이라 흐름이 비슷하게 가기 쉽다고 읽습니다.',
    '오행으로는 내 쪽이 상대 쪽을 낳는 자리라 내가 먼저 챙기는 쪽이 되기 쉽다고 읽습니다.',
    '오행으로는 내 쪽이 상대 쪽을 다스리는 자리라 내가 정하는 일이 많아지기 쉽다고 읽습니다.',
    '오행으로는 상대 쪽이 내 쪽을 다스리는 자리라 상대가 정하는 일이 많아지기 쉽다고 읽습니다.',
    '오행으로는 상대 쪽이 내 쪽을 낳는 자리라 상대가 먼저 챙기는 쪽이 되기 쉽다고 읽습니다.'][k];
}

// 띠로 본 사이. 띠는 입춘 기준 년주의 지지다. 육합, 삼합, 충, 같은 띠만 가르고 나머지는 표시가 없다고 적는다.
export type TtiKind = 'same' | 'hap' | 'samhap' | 'chung' | 'none';
export function ttiOf(x: number, y: number): Compat['tti'] {
  const a = ANIMALS[x], b = ANIMALS[y];
  const t = tieOf(x, y);
  const kind: TtiKind = t === 'same' || t === 'hap' || t === 'samhap' || t === 'chung' ? t : 'none';
  const line = kind === 'same' ? `두 사람 모두 ${a}띠입니다. 띠가 같으면 세상을 보는 눈이 닮기 쉽다고 읽습니다.`
    : kind === 'hap' ? `${a}띠와 ${b}띠는 육합을 이루는 띠입니다. 전통적으로 잘 어울리는 짝으로 읽습니다.`
    : kind === 'samhap' ? `${a}띠와 ${b}띠는 삼합으로 한 무리를 이루는 띠입니다. 뜻을 모으면 힘이 붙는 사이로 읽습니다.`
    : kind === 'chung' ? `${a}띠와 ${b}띠는 마주 보는 띠입니다. 전통적으로 부딪히기 쉬운 사이로 읽습니다. 서로 다른 점을 먼저 알아 두면 편합니다.`
    : `${a}띠와 ${b}띠는 합도 충도 아닌 띠입니다. ${zhiElLine(x, y)}`;
  return { me: a, you: b, kind, line };
}

export function compatError(a: Birth, b: Birth): string {
  return birthDateError(a.birth, a.cal, a.leap) ? '내 생년월일을 모두 골라 주세요.' : birthDateError(b.birth, b.cal, b.leap) ? '상대 생년월일을 모두 골라 주세요.' : '';
}

export function compat(a: Birth, b: Birth, kind: Kind): Compat | null {
  if (compatError(a, b)) return null;
  const me = side(a), you = side(b);
  const rel = relation(GAN_EL[me.dGan], GAN_EL[you.dGan]) as Rel;
  const ganHap = me.dGan !== you.dGan && ((me.dGan - you.dGan) % 5 + 5) % 5 === 0
    ? `두 사람의 일간 ${GAN_KO[me.dGan]}${josa(GAN_KO[me.dGan], '와')} ${GAN_KO[you.dGan]}${josa(GAN_KO[you.dGan], '는')} 천간합을 이루는 짝입니다. 전통적으로 서로 끌리기 쉬운 사이로 읽습니다.` : null;
  const x = me.dZhi, y = you.dZhi;
  const zx = ZHI_KO[x], zy = ZHI_KO[y];
  const branch: Compat['branch'] = ((x - y) % 12 + 12) % 12 === 6
    ? { kind: 'chung', line: `내 일지 ${zx}${josa(zx, '와')} 상대 일지 ${zy}${josa(zy, '가')} 마주 보는 자리입니다. 생활 방식이 부딪히기 쉽다고 읽습니다. 서로의 자리와 시간을 떼어 두면 편합니다.` }
    : HAP6.some(([p, q]) => (p === x && q === y) || (q === x && p === y))
      ? { kind: 'hap', line: `내 일지 ${zx}${josa(zx, '와')} 상대 일지 ${zy}${josa(zy, '가')} 짝을 이루는 자리입니다. 생활에서 손발이 맞기 쉽다고 읽습니다.` }
      : x === y ? { kind: 'same', line: `두 사람의 일지가 같은 ${zx}입니다. 생활 습관이 닮기 쉽다고 읽습니다.` } : null;
  const give = [0, 1, 2, 3, 4].filter(e => you.dist[e] === 0 && me.dist[e] >= 2);
  const take = [0, 1, 2, 3, 4].filter(e => me.dist[e] === 0 && you.dist[e] >= 2);
  return { me, you, rel, stem: STEM[rel], ganHap, tti: ttiOf(me.yZhi, you.yZhi), branch, branchEl: zhiElLine(x, y), give, take, talk: TALK[kind], note: KIND_NOTE[kind] ?? null };
}
export const STEM_TEXT = STEM;
