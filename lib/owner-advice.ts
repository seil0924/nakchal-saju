import 'server-only';
import { contracts, firstOffers, ownerGuide, type cardScene } from './owner-reading';
import type { PaidPreview } from './paid-preview';

type Scene = ReturnType<typeof cardScene>;
type Advice = {
  preview: NonNullable<PaidPreview['advice']>;
  steps: string[];
};

// 같은 기질도 궁금한 주제에 따라 시작할 일과 그다음 판단이 달라진다.
const openings = {
  비겁: {
    businessNext: '두 팀의 대기 시간을 줄인 경험을 다음 일감으로 연결하려면 어떻게 제안할까요?',
    business: '최근 두 팀 사이에서 대표님이 전화 한 통으로 풀어낸 일을 떠올려 보세요. 그때 누가 얼마나 덜 기다렸나요?',
    contract: '일을 부탁한 분과 추가 비용을 승인할 분의 이름을 견적서에 나란히 적어 보세요. 한 칸이 비면 그게 첫 질문입니다.',
    partner: '같이 일할 분에게 “지난번에 우리가 반반 나눴을 때, 먼저 쓴 돈은 다 돌려받았어요?”라고 물어보세요.',
    partnerNext: '누가 먼저 돈을 냈든, 뒤탈 없이 나누려면 어떻게 정할까요?',
    partnerCheck: '한 사람이 장비비를 먼저 냈다면 그 돈을 돌려주기 전과 후의 몫을 각각 계산해 보세요. 두 분의 계산이 다르면 첫 정산 전에 차이부터 풀어 두세요.',
  },
  식상: {
    businessNext: '내 솜씨를 보고 감탄한 손님에게 제작을 제안할까요, 가르쳐 드릴까요?',
    business: '최근 손님이 “이걸 어떻게 하셨어요?”라고 물었던 작업 하나를 골라 보세요. 손보기 전후가 보이는 사진 두 장이면 충분해요.',
    contract: '견적을 보낼 때, 한 번 더 손봐 드릴 수 있는 일과 처음부터 다시 해야 하는 일을 한 가지씩 예로 들어 보세요.',
    partner: '다음에 손님이 “이것도 조금 바꿔 주세요”라고 하면 누가 먼저 답할지 정해 보세요. 둘 다 바로 된다고 하면 납기가 흔들려요.',
    partnerNext: '고칠 방법이 바로 보여도, 가격과 납기는 누가 약속할까요?',
    partnerCheck: '한 분은 작업 시간을, 다른 한 분은 이미 잡힌 납품 일정을 확인해 보세요. 둘 중 하나라도 달라지면 고객에게 답하기 전에 새 일정을 함께 정하세요.',
  },
  재성: {
    businessNext: '거래처가 내게 매달 구매 조건을 비교해 달라고 할 만큼 가치가 있을까요?',
    business: '거래처가 매번 “어디서 사면 좋겠어요?”라고 묻는 품목 하나를 골라 보세요. 좋은 조건을 찾아주는 눈도 일감이 될 수 있어요.',
    contract: '다음 물량까지 맡아 달라는 말을 들으면 이번 주문의 잔금일과 다음 주문의 자재비 지급일을 한 달력에 표시해 보세요.',
    partner: '새 주문 이야기를 꺼낼 때 동업자에게 “지난번 납품 대금은 언제 다 들어오죠?”라는 질문을 맡겨 보세요.',
    partnerNext: '한 사람은 더 사고 싶고 한 사람은 기다리자면, 무엇을 기준으로 정할까요?',
    partnerCheck: '새로 사려는 물량을 이미 주문받은 몫과 예상으로 사 두는 몫으로 나눠 보세요. 첫 대금이 늦어질 때 미뤄도 되는 물량부터 합의해 두면 됩니다.',
  },
  관성: {
    businessNext: '한 번 맡은 점검을 정기적으로 의뢰받으려면 어디까지 해 드려야 할까요?',
    business: '지난달에 거래처가 대표님을 다시 부른 이유를 적어 보세요. 같은 곳을 두 번 확인해 달라고 했다면 정기적으로 맡길 일이 보일 수 있어요.',
    contract: '“끝까지 책임져 주세요”라는 부탁을 받으면 먼저 “무엇을 확인하시면 일이 끝난 걸로 볼까요?”라고 물어보세요.',
    partner: '이번 주 일정표에서 대표님 이름만 세 번 이상 적힌 일을 찾아보세요. 그중 완료 여부를 동료가 판단할 수 있는 일 하나를 골라 보세요.',
    partnerNext: '내가 매번 확인하지 않아도 되는 일은 어디까지일까요?',
    partnerCheck: '완료 사진 한 장을 두 분이 따로 보고 통과 여부를 정해 보세요. 판단이 같으면 그 항목부터 맡기고, 다르면 무엇을 더 봐야 하는지 기준을 적어 두세요.',
  },
  인성: {
    businessNext: '늘 무료로 해 주던 조언을 어떤 서비스로 제안하면 좋을까요?',
    business: '최근 무료로 답해 준 질문 중 상대가 그 말을 듣고 결정을 바꾼 사례 하나를 찾아보세요. 그 판단이 첫 상품의 단서예요.',
    contract: '상담 자료를 보내기 전에 “검토용으로 보시나요, 다른 현장에서도 쓰실 건가요?”라고 한 번 물어보세요.',
    partner: '함께 검토 중인 일이 있다면 각자 “이것만 알면 시작할 수 있다”는 조건을 한 가지씩 적어 보세요.',
    partnerNext: '자료가 더 필요한지, 이제 결정해도 되는지 어떻게 합의할까요?',
    partnerCheck: '더 알아볼 내용이 실제로 금액이나 착수일을 바꾸는지 확인하세요. 둘 다 그대로라면 먼저 시작할 부분을 정하고 남은 질문은 다음 회의로 넘겨 보세요.',
  },
} satisfies Record<Scene['group'], Record<'business'|'businessNext'|'contract'|'partner'|'partnerNext'|'partnerCheck', string>>;

export function ownerAdvice(scene: Scene, focusId?: string): Advice {
  const { group } = scene;
  const start = openings[group];
  switch (focusId) {
    case 'card-money':
      return { preview: { first: scene.tip, question: scene.money }, steps: [scene.example, scene.check] };
    case 'card-contract': {
      const deal = contracts[group];
      return { preview: { first: start.contract, question: deal.question }, steps: [deal.ask, deal.close] };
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
