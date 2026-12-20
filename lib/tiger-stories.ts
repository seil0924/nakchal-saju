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
    detail:'견적을 보낸 뒤 소식이 없다면, 지난해와 올해의 계약운을 견주고 다음 절기에 살필 신호를 읽어보세요.'},
  {topic:'income', label:'금전운', headline:'번 돈은 다 어디로 갔을까?', image:'luck', alt:'금빛 엽전을 높이 든 복호랑이',
    detail:'매출이 늘어도 남는 돈이 적다면, 내 사주에서 새 일감을 잡는 힘과 대금을 거두는 힘이 어떻게 다른지 살펴보세요.'},
  {topic:'expand', label:'사업운', headline:'지금 더 키워도 될까요?', image:'growth', alt:'엽전이 열린 나무를 키우는 복호랑이',
    detail:'일손을 늘릴지, 하던 일을 다질지 망설여진다면 내 사주에서 일이 늘 때 드러나는 기질과 올해 흐름을 먼저 짚어보세요.'},
  {topic:'trust', label:'동업운', headline:'이 사람과 계속 갈까요?', image:'team', alt:'까치와 감을 나누는 복호랑이',
    detail:'믿고 맡긴 일 때문에 마음이 불편하다면, 내 사주에서 사람을 믿는 방식과 서로의 몫을 정할 때 드러나는 기질을 읽어보세요.'},
  {topic:'relief', label:'한숨 돌릴 때', headline:'언제쯤 좀 편해질까요?', image:'cloud', alt:'구름 위에서 눈을 감고 쉬는 복호랑이',
    detail:'혼자 감당할 일이 많으셨나요? 사주에서 내게 책임이 몰리는 때와 주변의 도움을 기대해 볼 때를 함께 짚어봅니다.'},
  {topic:'continue', label:'사업의 갈림길', headline:'이 일을 계속해도 될까요?', image:'think', alt:'돋보기로 두루마리를 살피는 복호랑이',
    detail:'계속하기엔 버겁고 그만두기엔 아쉽다면, 지금까지 내 일을 지탱한 강점과 올해 유독 힘이 드는 부분을 나누어 읽어보세요.'},
  {topic:'start', label:'창업운', headline:'첫걸음은 언제 뗄까요?', image:'timing', alt:'까치와 달력을 살피는 복호랑이',
    detail:'새 사업을 준비 중이라면 내 기질에 맞는 첫 일감과 준비한 것을 손님 앞에 보여 줄 때 살필 신호를 읽어보세요.'},
] as const satisfies readonly Story[];

export function storyFor(topic:string){
  return stories.find(story=>story.topic===topic);
}
