import type { ENTRY_QUESTIONS } from './reading-focus';

// 안내 페이지와 상품 선택 화면이 같은 장으로 이어지게 한다.
type Topic = readonly [key: string, title: string, question: string, body: string];
export const ownerTopics = [
  ['business', '사업운', '내가 키우면 좋을 일은 뭘까?', '운영 중인 사업에서 더 키울 일과 창업할 때 강점을 살릴 분야를 살펴봐요.'],
  ['money', '금전운', '나는 언제 돈이 모일까?', '재물이 나에게 들어오는 길과 재성이 찾아오는 해를 함께 읽어요.'],
  ['contract', '계약운', '어떤 약속이 내게 복이 될까?', '신뢰가 기회가 될 때와 무거운 책임이 될 때를 짚어요.'],
  ['partner', '동업운', '혼자 할까, 손잡고 갈까?', '내가 편하게 맡을 역할과 곁에서 부족한 점을 채워 줄 사람을 살펴봐요.'],
] as const satisfies readonly Topic[];

export type OwnerTopicKey = typeof ownerTopics[number][0];
export function topicFocus(key: OwnerTopicKey) {
  return `card-${key}` as const satisfies keyof typeof ENTRY_QUESTIONS;
}
export function topicHref(key: OwnerTopicKey) {
  return '/reading?cat=daepyo&q=' + topicFocus(key);
}

export const ownerContents = ['타고난 기질', '사업운', '금전운', '대운과 재물의 시기', '계약운', '동업운', '닮은 사업가', '올해부터 3년'] as const;
