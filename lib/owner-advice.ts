import 'server-only';
import { contracts, firstOffers, ownerGuide, type cardScene } from './owner-reading';
import type { PaidPreview } from './paid-preview';

type Scene = ReturnType<typeof cardScene>;
type Advice = {
  preview: NonNullable<PaidPreview['advice']>;
  steps: string[];
};

// 같은 기질도 궁금한 주제에 따라 시작할 일과 그다음 판단이 달라진다.
// 창업 단계를 선택하지 않은 기존 주문에만 두 사례를 함께 제공한다.
export const businessExamples = {
  비겁: {
    running: '이번 주에 대표님이 중간에서 대신 받은 전화를 떠올려 보세요. 누구를 언제 만나면 되는지 알려 주는 것만으로 끝났다면 그 일은 다른 사람에게도 맡길 수 있어요. 서로 조건이 달랐던 전화에 대표님의 시간이 더 필요합니다.',
    starting: '여럿이 함께할 일 하나에서 가장 바쁜 한 시간만 맡아 보세요. 그 한 시간을 편하게 넘기기 위해 손님이 누구에게 몇 번씩 연락해야 하는지 보면 대신 맡을 일이 보입니다.',
  },
  식상: {
    running: '가장 손이 많이 가는 부분을 단골에게 보여 주고, 다음에도 꼭 필요한지 물어보세요. 없어도 좋다면 그만큼 수고를 덜 수 있어요. 그 대목 때문에 다시 온다면 오히려 거기에 시간을 더 쓸 이유가 있습니다.',
    starting: '첫 사례를 본 사람에게 어디가 달라졌는지 설명해 달라고 해 보세요. 손님은 전혀 다른 부분을 짚을 수 있어요. 그 사람이 쓴 말 그대로 다른 한 분에게도 소개해 보는 겁니다.',
  },
  재성: {
    running: '가장 많이 사 간 손님과 한 번에 조금씩 꾸준히 사 가는 손님을 한 달치로 비교해 보세요. 준비하는 횟수와 돈을 받기까지 걸린 날을 함께 보면 어느 쪽에 시간을 더 쓸지 가늠하기 쉬워요.',
    starting: '손님이 지금 돈을 내고도 참고 있는 불편을 하나 고르세요. 그 불편을 덜 방법을 찾아온 뒤에도 처음 쓰던 곳을 고른다면, 오래 거래해서 얻는 이점이 무엇인지 먼저 물어보세요.',
  },
  관성: {
    running: '한 번 끝낸 일에 손님이 다시 연락한 날짜를 달력에 표시해 보세요. 계절마다 같은 부탁이 오면 그때보다 조금 이르게 연락할 수 있어요. 내가 놓친 부분을 뒤늦게 바로잡은 날은 따로 빼고 세세요.',
    starting: '겪어 본 실수 세 가지를 떠올리고 같은 일을 앞둔 분에게 알려 주세요. 이 가운데 “처음부터 같이 봐 주실래요?” 하는 항목이 생기면 그날 맡을 내용부터 좁혀 봅니다.',
  },
  인성: {
    running: '상담했던 손님이 실제로 무엇을 골랐는지 세 분에게만 물어보세요. 한마디 조언으로 끝난 질문과 그분의 사정을 따로 알아야 답할 수 있던 질문을 가르면 값을 청할 자리가 보입니다.',
    starting: '아는 분의 어려운 결정을 한 번만 거들어 보세요. 처음에 얼마나 많이 알려 줬는지보다 그분이 집에 가서 누구에게 무슨 말로 결정을 설명했는지 들어 볼 만합니다.',
  },
} satisfies Record<Scene['group'], { running: string; starting: string }>;

const openings = {
  비겁: {
    moneyNext: '둘이 200만 원을 받고 한 사람이 30만 원을 먼저 냈다면?',
    contractNext: '두 사람이 다른 말을 할 때 누구에게 확인할까요?',
    businessNext: '두 팀의 대기 시간을 줄인 경험을 다음 일감으로 연결하려면 어떻게 제안할까요?',
    business: '최근 두 팀 사이에서 대표님이 전화 한 통으로 풀어낸 일을 떠올려 보세요. 그때 누가 얼마나 덜 기다렸나요?',
    contract: '일을 부탁한 분과 추가 비용을 승인할 분의 이름을 견적서에 나란히 적어 보세요. 한 칸이 비면 그게 첫 질문입니다.',
    partner: '같이 일할 분에게 “지난번에 우리가 반반 나눴을 때, 먼저 쓴 돈은 다 돌려받았어요?”라고 물어보세요.',
    partnerNext: '한 사람이 먼저 낸 예약금은 언제 돌려줄까요?',
    partnerCheck: '한 사람이 예약금을 먼저 냈다면 그 돈을 돌려주기 전과 후의 몫을 각각 계산해 보세요. 두 분의 계산이 다르면 첫 정산 전에 차이부터 풀어 두세요.',
  },
  식상: {
    moneyNext: '첫 작업 두 시간, 수정 세 번. 다음 견적엔 어떻게 적을까요?',
    contractNext: '“조금만 바꿔 주세요.” 추가 비용을 어떻게 꺼낼까요?',
    businessNext: '내 솜씨를 궁금해하는 손님에게 직접 해 드릴까요, 가르쳐 드릴까요?',
    business: '손님이 “이걸 어떻게 하셨어요?”라고 물었던 일 하나를 골라 보세요. 그때 손님이 겪던 불편이 어떻게 달라졌나요?',
    contract: '견적을 보낼 때, 한 번 더 손봐 드릴 수 있는 일과 처음부터 다시 해야 하는 일을 한 가지씩 예로 들어 보세요.',
    partner: '다음에 손님이 “이것도 조금 바꿔 주세요”라고 하면 누가 먼저 답할지 정해 보세요. 둘 다 바로 된다고 하면 다음 약속이 밀릴 수 있어요.',
    partnerNext: '고칠 방법이 바로 보여도, 가격과 날짜는 누가 약속할까요?',
    partnerCheck: '한 사람은 추가로 필요한 시간을, 다른 사람은 이미 잡힌 약속을 확인하세요. 일정이나 비용이 달라진다면 두 사람이 먼저 합의한 뒤 한 사람이 손님에게 답하는 편이 좋습니다.',
  },
  재성: {
    moneyNext: '100만 원을 쓰고 120만 원을 받는 두 거래, 어디가 다를까요?',
    contractNext: '이달 말에 끝내도 확인이 다음 달이면 입금은 언제일까요?',
    businessNext: '거래처가 내게 매달 구매 조건을 비교해 달라고 할 만큼 가치가 있을까요?',
    business: '거래처가 매번 “어디서 사면 좋겠어요?”라고 묻는 품목 하나를 골라 보세요. 좋은 조건을 찾아주는 눈도 일감이 될 수 있어요.',
    contract: '다음 일까지 맡아 달라는 말을 들으면 이번 잔금을 받을 날과 다음 준비에 돈이 들어갈 날을 달력 한 장에 적어 보세요.',
    partner: '새 주문 이야기를 꺼낼 때 동업자에게 “지난번 일한 돈은 언제 다 들어오죠?”라는 질문을 맡겨 보세요.',
    partnerNext: '한 사람은 더 사고 싶고 한 사람은 기다리자면, 무엇을 기준으로 정할까요?',
    partnerCheck: '새로 사려는 물량을 이미 주문받은 몫과 예상으로 사 두는 몫으로 나눠 보세요. 첫 대금이 늦어질 때 미뤄도 되는 물량부터 합의해 두면 됩니다.',
  },
  관성: {
    moneyNext: '수업은 끝났는데 입금이 한 주 더 걸린 까닭은 뭘까요?',
    contractNext: '끝난 부분과 손볼 부분이 섞여 있으면 어떻게 확인받을까요?',
    businessNext: '한 번 맡은 점검을 정기적으로 의뢰받으려면 어디까지 해 드려야 할까요?',
    business: '지난달에 거래처가 대표님을 다시 부른 이유를 적어 보세요. 같은 문제를 두 번 확인해 달라고 했다면 정기적으로 맡을 일이 보일 수 있어요.',
    contract: '“끝까지 책임져 주세요”라는 부탁을 받으면 먼저 “무엇을 확인하시면 일이 끝난 걸로 볼까요?”라고 물어보세요.',
    partner: '이번 주 일정표에서 대표님 이름만 세 번 이상 적힌 일을 찾아보세요. 그중 완료 여부를 동료가 판단할 수 있는 일 하나를 골라 보세요.',
    partnerNext: '같은 사진을 보고도 두 사람의 판단이 다르다면?',
    partnerCheck: '완료 사진 한 장을 두 분이 따로 보고 통과 여부를 정해 보세요. 판단이 같으면 그 항목부터 맡기고, 다르면 무엇을 더 봐야 하는지 기준을 적어 두세요.',
  },
  인성: {
    moneyNext: '반나절 알아본 일이 전화 한 통으로 끝난다면?',
    contractNext: '상담 뒤에 원본 파일까지 달라면 어떻게 답할까요?',
    businessNext: '늘 무료로 해 주던 조언을 어떤 서비스로 제안하면 좋을까요?',
    business: '대가 없이 해 준 조언을 듣고 상대가 결정을 바꾼 적이 있는지 떠올려 보세요. 그 판단이 다음 일감의 단서예요.',
    contract: '상담 자료를 보내기 전에 “검토용으로 보시나요, 다른 분들도 쓰실 건가요?”라고 한 번 물어보세요.',
    partner: '함께 검토 중인 일이 있다면 각자 “이것만 알면 시작할 수 있다”는 조건을 한 가지씩 적어 보세요.',
    partnerNext: '두 사람이 궁금한 게 다를 때 무엇부터 알아볼까요?',
    partnerCheck: '더 알아볼 내용이 실제로 금액이나 착수일을 바꾸는지 확인하세요. 둘 다 그대로라면 먼저 시작할 부분을 정하고 남은 질문은 다음 회의로 넘겨 보세요.',
  },
} satisfies Record<Scene['group'], Record<'moneyNext'|'contractNext'|'business'|'businessNext'|'contract'|'partner'|'partnerNext'|'partnerCheck', string>>;

export function ownerAdvice(scene: Scene, focusId?: string): Advice {
  const { group } = scene;
  const start = openings[group];
  switch (focusId) {
    case 'card-money':
      return { preview: { first: scene.tip, question: start.moneyNext }, steps: [scene.example, scene.check] };
    case 'card-contract': {
      const deal = contracts[group];
      return { preview: { first: start.contract, question: start.contractNext }, steps: [deal.ask, deal.close] };
    }
    case 'card-partner':
      return {
        preview: { first: start.partner, question: start.partnerNext },
        steps: [ownerGuide[group].agreement, start.partnerCheck],
      };
    default: {
      const offer = firstOffers[group];
      return {
        preview: { first: start.business, question: start.businessNext },
        steps: [offer.pitch, offer.evidence],
      };
    }
  }
}
