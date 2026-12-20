import 'server-only';
import { resolveBirth, yearGanji } from './manse-core';
import { birthPlace } from './korea-city';
import { currentBlock, daeunOf, spanText } from './daeun';
import { sajuYearOf, type Chart } from './engine';
import { HIDDEN_STEMS } from './saju-interpretation';
import { stemStar } from './ilgan';
import { GAN_KO, ZHI_KO, type Star } from './siksin';

type CycleInput = {
  birth: string; time?: string | null; cal?: 'solar' | 'lunar'; leap?: boolean;
  city?: string; gender?: 'M' | 'F';
};

// 천간과 일간의 관계에서 출발해 대표가 실제로 살필 수 있는 질문으로 잇는다.
const advice: Record<Star, [string, string]> = {
  비견: ['내 이름으로 맡는 일', '내가 직접 해야 고객이 다시 찾는 일과, 동료에게 넘겨도 품질이 같은 일을 나눠 보세요.'],
  겁재: ['동료와 나누는 몫', '함께 따낸 일이라면 매출을 나누기 전에 먼저 낸 자재비와 각자 쓴 시간을 맞춰 보세요.'],
  식신: ['반복해서 팔 수 있는 기술', '매번 처음부터 다시 만드는 작업 하나를 골라 기본형과 추가 옵션의 가격을 나눠 보세요.'],
  상관: ['새 제안을 내는 힘', '늘 하던 방식의 문제를 짚었다면, 바꿨을 때 줄어드는 시간까지 한 장에 담아 제안해 보세요.'],
  편재: ['새 거래가 만드는 현금 흐름', '큰 주문을 비교할 때 첫 입금 전까지 내 돈으로 버텨야 할 기간과 비용도 함께 적어 보세요.'],
  정재: ['받기로 한 돈을 남기는 일', '계약서의 잔금 조건과 실제 입금일을 맞춰 보고, 자주 늦어지는 검수 절차부터 손보세요.'],
  편관: ['책임이 커지는 자리', '빠듯한 일정을 제안받으면 내가 통제할 수 있는 범위와 지연 시 책임을 함께 확인하세요.'],
  정관: ['기준과 신뢰', '자격과 납품 실적이 일감으로 이어지는 분야라면, 다음 심사에서 확인할 증빙을 먼저 모아 두세요.'],
  편인: ['전문 지식을 파고드는 일', '조사 시간이 길어지는 일은 첫 진단만 따로 제공해 보세요. 고객이 어떤 판단에 값을 매기는지 알 수 있어요.'],
  정인: ['배운 것을 자산으로 남기기', '자주 받는 질문을 매뉴얼로 남겨 보세요. 다음 고객에게 설명하는 시간과 인수인계 비용을 줄일 수 있어요.'],
};

const pad = (n: number) => String(n).padStart(2, '0');
export function ownerCycle(input: CycleInput, c: Chart, today: string, throughYear?:number) {
  const place = birthPlace(input.time ? input.city : undefined);
  const birth = resolveBirth(input.birth, input.time || null, input.cal, input.leap, place);
  const minute = birth.hf === null ? null : Math.round(birth.hf * 60);
  const timeNote = minute === null
    ? '태어난 시간을 몰라 시주를 제외한 여섯 글자로 읽었어요.'
    : `${place.label ?? '한국'} 경도 ${place.lng}° 기준 · 보정 시각 ${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
  const [y, m, d] = today.split('-').map(Number);
  const base = sajuYearOf(y, m, d);
  const years = Array.from({ length: 8 }, (_, k) => {
    const year = base + k;
    const { g, z, hanja } = yearGanji(year);
    const star = stemStar(c.dGan, g);
    const hidden = HIDDEN_STEMS[z];
    const branchStar = stemStar(c.dGan, hidden[hidden.length - 1]);
    return { year, hanja, branchStar, name: GAN_KO[g] + ZHI_KO[z], star, title: advice[star][0], tip: advice[star][1] };
  });
  if (input.gender !== 'M' && input.gender !== 'F') return { timeNote, years, cycle: null };
  const v = daeunOf({ jd: birth.jd, yGan: c.yGan, mGan: c.mGan, mZhi: c.mZhi, dGan: c.dGan, male: input.gender === 'M' },throughYear);
  const blocks = v.blocks.map(({ from, ganji, ganjiKo, star }) => ({
    from, ganji, ganjiKo, star, title: advice[star][0], tip: advice[star][1],
  }));
  const index = currentBlock(v, today);
  const last = blocks[blocks.length - 1].from;
  const finished = y * 12 + m >= (last.y + 10) * 12 + last.m;
  return { timeNote, years, cycle: {
    forward: v.forward, span: spanText(v.startYears), jeol: v.jeol, days: v.days.toFixed(1),
    blocks, index: finished ? -1 : index, finished, estimated: !input.time,
  } };
}
export type OwnerCycle = ReturnType<typeof ownerCycle>;
