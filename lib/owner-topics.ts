import type { ENTRY_QUESTIONS } from './reading-focus';

// 안내 페이지와 상품 선택 화면이 같은 장으로 이어지게 한다.
type Topic = readonly [key: string, title: string, question: string, body: string];
export const ownerTopics = [
  ['business', '사업운', '내 기술을 직접 팔까, 가르칠까?', '같은 결과물을 보고 고객이 무엇을 물어보는지에 따라 첫 상품과 시험할 방법을 살펴봐요.'],
  ['money', '금전운', '큰 주문을 받고도 왜 통장이 비었을까?', '매출이 생긴 날과 실제로 돈이 들어온 날 사이에 내가 먼저 부담한 비용을 짚어요.'],
  ['contract', '계약운', '“검수 후 지급”이면 언제 받을 수 있을까?', '무엇을 완료로 볼지, 누가 확인할지, 거래처에 어떻게 물어볼지 사례로 읽어요.'],
  ['partner', '동업운', '비용과 결정권도 반씩 나누면 될까?', '직접 맡을 일과 함께 결정할 일을 나누고 동업자에게 건넬 말을 찾아봐요.'],
] as const satisfies readonly Topic[];

export type OwnerTopicKey = typeof ownerTopics[number][0];
export function topicFocus(key: OwnerTopicKey) {
  return `card-${key}` as const satisfies keyof typeof ENTRY_QUESTIONS;
}
export function topicHref(key: OwnerTopicKey) {
  return '/reading?cat=daepyo&q=' + topicFocus(key);
}
