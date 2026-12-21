import type { OwnerConcern } from './owner-concern';

type Story = {
  topic: OwnerConcern | null;
  label: string;
  headline: string;
  image: string;
  alt: string;
  detail: string;
};

// 글자 수와 그림의 무게를 맞춘 표지. 링크를 열거나 예시를 읽어도 같은 고민을 유지한다.
export const stories = [
  {topic:null, label:'사장님,', headline:'뭐가 마음에 걸리세요?', image:'smile', alt:'엽전 위에서 웃는 복호랑이와 까치', detail:''},
  {topic:'contracts', label:'계약운', headline:'계약은 언제 풀릴까요?', image:'consult', alt:'붓을 들어 계약서를 쓰는 복호랑이',
    detail:'“견적 잘 받았습니다.” 그 뒤로 연락이 뜸한가요? 지난해와 올해의 계약운을 비교하고, 다음 절기에 거래처와 다시 짚을 조건을 읽어보세요.'},
  {topic:'income', label:'금전운', headline:'번 돈은 다 어디로 갔을까?', image:'luck', alt:'금빛 엽전을 높이 든 복호랑이',
    detail:'지난달 매출은 늘었는데 월급날이 지나니 정작 내 몫이 적나요? 내 사주에서 일감을 따는 힘과 대금을 거두는 힘을 나눠 봅니다.'},
  {topic:'expand', label:'사업운', headline:'지금 더 키워도 될까요?', image:'growth', alt:'엽전이 열린 나무를 키우는 복호랑이',
    detail:'사람을 뽑자니 다음 달이 걱정되고, 혼자 하자니 주문을 놓치시나요? 일이 늘 때 내 사주에서 먼저 드러나는 기질과 올해의 흐름을 봅니다.'},
  {topic:'trust', label:'동업운', headline:'이 사람과 계속 갈까요?', image:'team', alt:'까치와 감을 나누는 복호랑이',
    detail:'처음엔 반반이던 일이 어느새 내 쪽으로 기울었나요? 내 사주에서 사람을 믿고 맡기는 방식과 몫을 정할 때의 기질을 읽어보세요.'},
  {topic:'relief', label:'한숨 돌릴 때', headline:'언제쯤 좀 편해질까요?', image:'cloud', alt:'구름 위에서 눈을 감고 쉬는 복호랑이',
    detail:'직원에게도 가족에게도 말 못한 걱정이 있으셨나요? 내 사주에 책임이 몰리는 때와 주변에 손을 내밀기 좋은 때를 함께 짚어봅니다.'},
  {topic:'continue', label:'사업의 갈림길', headline:'이 일을 계속해도 될까요?', image:'think', alt:'돋보기로 두루마리를 살피는 복호랑이',
    detail:'접기엔 그동안 쌓아 온 게 많고, 계속하자니 마음이 무거우신가요? 지금껏 사업을 지탱한 강점과 올해 유독 버거운 일을 나눠 읽어요.'},
  {topic:'start', label:'창업운', headline:'첫걸음은 언제 뗄까요?', image:'timing', alt:'까치와 달력을 살피는 복호랑이',
    detail:'준비는 오래 했는데 첫 손님에게 얼마를 받을지 망설여지나요? 내 기질에 맞는 첫 일감과 손님 앞에 내놓을 시기를 짚어봅니다.'},
] as const satisfies readonly Story[];

export function storyFor(topic:string){
  return stories.find(story=>story.topic===topic);
}
