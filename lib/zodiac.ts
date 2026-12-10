// lib/zodiac.ts — 띠별 오늘의 운세(2026-12-08, 낙찰사주 2.0 기획서 4단계).
// 띠는 태어난 해의 지지다. 그날 일진의 지지와 띠의 지지가 어떤 사이인지로 그날의 주제를 적는다.
//   같은 글자, 육합, 삼합, 충은 전통 관계 그대로 읽는다.
//   넷 중 어느 것도 아니면 두 지지의 오행이 서로 어떤 사이인지(같다, 내가 낳는다, 내가 다스린다, 나를 다스린다, 나를 낳는다)로 읽는다.
// 지킬 것은 lib/fortune 과 같다. 점수를 매기지 않고, 결과를 단정하지 않는다. lib/__tests__/zodiac.test.ts 가 잡는다.
import { ZHI, ZHI_EL, GAN_EL } from './manse-core';
import { ZHI_KO, GAN_KO } from './siksin';
import { dayPillar } from './fortune';
import { josa } from './josa';

export const ZODIAC_VERSION = '2026.12.1';   // 문장을 고치면 올린다
export const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'] as const;
export type Tie = 'same' | 'hap' | 'samhap' | 'chung' | 'bi' | 'sik' | 'jae' | 'gwan' | 'in';
export const TIE_KO: Record<Tie, string> = { same: '같은 글자', hap: '육합', samhap: '삼합', chung: '충', bi: '같은 오행', sik: '내가 낳는 오행', jae: '내가 다스리는 오행', gwan: '나를 다스리는 오행', in: '나를 낳는 오행' };

type Text3 = { head: string; line: string; ask: string };
export const ZODIAC_TEXT: Record<Tie, Text3> = {
  same: { head: '익숙한 방식이 힘을 얻는 날', line: '띠와 그날 지지가 같은 글자입니다. 늘 하던 방식이 잘 통하기 쉽고, 내 고집도 함께 세지기 쉬운 날로 읽습니다.', ask: '오늘 한 번쯤 다른 사람의 방식을 들어 볼 일이 있나요?' },
  hap: { head: '사람과 뜻을 맞추기 좋은 날', line: '띠와 그날 지지가 짝을 이루는 육합입니다. 전통적으로 함께하는 일이 어울리는 날로 읽습니다.', ask: '오늘 먼저 연락해 보고 싶은 사람은 누구인가요?' },
  samhap: { head: '여럿이 모이면 힘이 붙는 날', line: '띠와 그날 지지가 같은 무리를 이루는 삼합입니다. 혼자 하던 일을 여럿과 나누면 속도가 붙기 쉽다고 읽습니다.', ask: '함께하자고 청하면 가벼워질 일이 있나요?' },
  chung: { head: '자리가 움직이기 쉬운 날', line: '띠와 그날 지지가 마주 보는 충입니다. 전통적으로 일정과 자리가 바뀌기 쉬운 날로 읽습니다. 약속 사이에 여유를 두면 편합니다.', ask: '오늘 일정에서 뒤로 미뤄도 되는 것은 무엇인가요?' },
  bi: { head: '내 생각이 또렷해지는 날', line: '띠와 그날 지지의 오행이 같습니다. 내 기준이 분명해지기 쉬운 날로 읽습니다.', ask: '오늘 내 기준으로 정하고 싶은 일은 무엇인가요?' },
  sik: { head: '해 오던 일을 내놓는 날', line: '띠의 오행이 그날 지지의 오행을 낳습니다. 말하고 만들고 보여 주는 일이 어울리는 날로 읽습니다.', ask: '미뤄 둔 것 가운데 오늘 꺼내 보일 것은 무엇인가요?' },
  jae: { head: '챙기고 마무리하는 날', line: '띠의 오행이 그날 지지의 오행을 다스립니다. 살림과 일의 끝을 챙기는 데 마음이 가기 쉬운 날로 읽습니다.', ask: '오늘 안에 매듭지으면 마음이 놓일 일은 무엇인가요?' },
  gwan: { head: '맡은 일을 차분히 하는 날', line: '그날 지지의 오행이 띠의 오행을 다스립니다. 정해진 약속과 맡은 일이 먼저 눈에 들어오기 쉬운 날로 읽습니다.', ask: '오늘 지키기로 한 약속 가운데 가장 먼저 할 것은 무엇인가요?' },
  in: { head: '쉬면서 채우는 날', line: '그날 지지의 오행이 띠의 오행을 낳습니다. 배우고 도움을 받는 일이 어울리는 날로 읽습니다.', ask: '오늘 누구에게 무엇을 물어보고 싶은가요?' },
};

const HAP: [number, number][] = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const EL_TIE: Tie[] = ['bi', 'sik', 'jae', 'gwan', 'in'];

// 띠(me: 0~11)와 그날 지지(zhi)의 사이.
export function tieOf(me: number, zhi: number): Tie {
  if (me === zhi) return 'same';
  const gap = ((me - zhi) % 12 + 12) % 12;
  if (gap === 6) return 'chung';
  if (HAP.some(([x, y]) => (x === me && y === zhi) || (y === me && x === zhi))) return 'hap';
  if (gap === 4 || gap === 8) return 'samhap';
  return EL_TIE[((ZHI_EL[zhi] - ZHI_EL[me]) % 5 + 5) % 5];
}

// 그 띠가 되는 해. 띠는 입춘에 바뀌므로 1월과 2월 초에 태어난 사람은 앞 해의 띠일 수 있다.
export function zodiacYears(me: number, from = 1936, to = 2025): number[] {
  const out: number[] = [];
  for (let y = from; y <= to; y++) if (((y - 4) % 12 + 12) % 12 === me) out.push(y);
  return out;
}

// 그날 천간과 띠의 오행 사이. 지지끼리의 사이(tie)만 쓰면 같은 날 여러 띠가 같은 문장을 받는다. 천간을 겹쳐 띠마다 읽을거리를 가른다.
const SKY_TEXT = [
  '내 띠와 같은 기운이라 하던 대로 밀고 가는 힘이 붙기 쉽습니다.',
  '내 띠가 낳는 기운이라 겉으로는 베풀고 내주는 일이 생기기 쉽습니다.',
  '내 띠가 다스리는 기운이라 겉으로는 챙기고 정리할 거리가 눈에 띄기 쉽습니다.',
  '내 띠를 다스리는 기운이라 겉으로는 지켜야 할 일이 먼저 보이기 쉽습니다.',
  '내 띠를 살리는 기운이라 겉으로는 도움과 소식이 들어오기 쉽습니다.',
];
export type ZodiacRead = { idx: number; animal: string; zhi: string; zhiKo: string; years: number[]; tie: Tie; tieKo: string; with: string; sky: string } & Text3;

export function zodiacDay(ymd: string): ZodiacRead[] {
  const { zhi: z, gan } = dayPillar(ymd);
  const g = GAN_KO[gan];
  return ANIMALS.map((animal, i) => {
    const tie = tieOf(i, z);
    const a = ZHI_KO[i], b = ZHI_KO[z];
    return { idx: i, animal, zhi: ZHI[i], zhiKo: a, years: zodiacYears(i), tie, tieKo: TIE_KO[tie], with: `${a}${josa(a, '와')} ${b}`, sky: `그날 천간 ${g}${josa(g, '는')} ${SKY_TEXT[((GAN_EL[gan] - ZHI_EL[i]) % 5 + 5) % 5]}`, ...ZODIAC_TEXT[tie] };
  });
}
