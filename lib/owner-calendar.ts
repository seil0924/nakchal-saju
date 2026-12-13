import type { OwnerCycle } from './owner-cycle';
import type { Star } from './siksin';

export const calendarTopics = ['사업운', '금전운', '계약운', '동업운'] as const;
type Topic = typeof calendarTopics[number];
type Year = OwnerCycle['years'][number];

// 일간과 세운의 관계를 각 주제에서 어떤 질문으로 읽는지 밝힌다.
// 천간과 본기는 따로 확인하고, 같은 십성이 두 곳에 있어도 두 해로 세지 않는다.
const themes: Record<Star, { topic: Topic; title: string; question: string }> = {
  식신: { topic:'사업운', title:'반복 판매', question:'이번에 만든 것 중 다음 주문에도 그대로 쓸 수 있는 부분은 어디까지인가요?' },
  상관: { topic:'사업운', title:'제안과 개선', question:'고객이 지금 쓰는 방식보다 시간이나 비용을 얼마나 줄였는지 보여줄 수 있나요?' },
  정재: { topic:'금전운', title:'정기 수입', question:'매달 같은 날에 들어오기로 한 돈이 실제로 들어온 날짜는 언제였나요?' },
  편재: { topic:'금전운', title:'새 거래', question:'새 주문을 받아 첫 대금을 받기 전까지 가장 많은 현금이 필요한 날은 언제인가요?' },
  정관: { topic:'계약운', title:'검수 기준', question:'담당자가 바뀌어도 같은 기준으로 납품 완료를 인정받을 수 있나요?' },
  편관: { topic:'계약운', title:'일정과 책임', question:'거래처 사정으로 착수가 늦어지면 납기와 지연 책임은 어떻게 달라지나요?' },
  비견: { topic:'동업운', title:'역할 분담', question:'두 사람이 같은 결정을 내리려 할 때 마지막 판단은 누가 하나요?' },
  겁재: { topic:'동업운', title:'공동 정산', question:'동업자가 먼저 낸 비용과 함께 번 이익을 어떤 순서로 나눌 건가요?' },
  정인: { topic:'사업운', title:'경험 전수', question:'다음 직원이 같은 실수를 피하려면 어떤 과정을 한 장에 남겨야 할까요?' },
  편인: { topic:'사업운', title:'전문성 검증', question:'더 조사하기 전에 고객에게 먼저 보여줄 수 있는 작은 진단 결과가 있나요?' },
};

// 표시가 없는 해도 선택한 관점을 유지한다. 예를 들어 식신의 반복성을
// 금전운에서는 재주문 원가로, 계약운에서는 주문 사양으로 읽는다.
const questions: Record<Star, Record<Topic, string>> = {
  식신: {
    사업운: themes.식신.question,
    금전운: '재주문을 받았을 때 첫 주문보다 줄어든 작업비와 새로 늘어난 재료비 중 어느 쪽이 큰가요?',
    계약운: '같은 제품을 다시 주문해도 사양과 단가를 그대로 적용할 수 있는 기한은 언제까지인가요?',
    동업운: '반복 주문을 한 사람이 맡더라도 다른 사람이 품질을 확인할 기준이 있나요?',
  },
  상관: {
    사업운: themes.상관.question,
    금전운: '기존 견적에서 개선안을 빼면 작업 시간이 얼마나 줄어드나요? 그 차이에 값을 매겨 보세요.',
    계약운: '처음 합의한 사양을 바꾸기 전에 새 비용과 납기를 누구에게 승인받아야 하나요?',
    동업운: '한 사람이 일하는 방식을 바꾸고 싶어 할 때 둘이 합의할 수 있는 시험 기간은 얼마인가요?',
  },
  정재: {
    사업운: '지난 석 달간 같은 이유로 찾아온 고객에게 정기적으로 제공할 수 있는 일은 무엇인가요?',
    금전운: themes.정재.question,
    계약운: '매달 청구서를 보내는 날과 거래처가 실제로 입금하는 날이 계약서에 각각 적혀 있나요?',
    동업운: '공동 매출에서 매달 각자 가져갈 보수와 회사에 남겨둘 돈을 구분했나요?',
  },
  편재: {
    사업운: '새 거래처에서 큰 주문이 오면 기존 고객의 일정을 지키면서 얼마까지 받을 수 있나요?',
    금전운: themes.편재.question,
    계약운: '첫 거래에서 자재를 주문하기 전에 어떤 증빙을 받고 얼마를 선지급 받기로 했나요?',
    동업운: '새 거래처를 소개한 사람과 실제 납품을 맡은 사람의 몫은 어떻게 정할까요?',
  },
  정관: {
    사업운: '담당자가 달라져도 고객이 같은 품질을 받으려면 어떤 기준을 먼저 맞춰야 하나요?',
    금전운: '납품을 마쳤는데 검수 서류 한 장이 없어 대금 청구가 늦어진 일이 있었나요?',
    계약운: themes.정관.question,
    동업운: '공동 명의로 약속하기 전에 두 사람의 승인이 모두 필요한 거래는 어떤 것인가요?',
  },
  편관: {
    사업운: '급한 주문이 겹칠 때 먼저 약속한 납기를 지키기 위해 거절해야 할 일은 무엇인가요?',
    금전운: '급행 주문에 필요한 외주비와 야간 수당을 더하고도 평소만큼 남나요?',
    계약운: themes.편관.question,
    동업운: '급한 현장에서 동업자에게 연락이 닿지 않아도 혼자 결정할 수 있는 범위는 어디까지인가요?',
  },
  비견: {
    사업운: '대표와 같은 숙련도를 가진 사람이 한 명 더 있다면 어떤 일을 두 배로 받을 수 있을까요?',
    금전운: '함께 일한 사람이 쓴 시간까지 원가에 넣어도 지금 단가를 유지할 수 있나요?',
    계약운: '함께 납품한 결과물에 수정 요청이 오면 어느 업체가 고객에게 최종 답변을 주나요?',
    동업운: themes.비견.question,
  },
  겁재: {
    사업운: '함께 장비를 쓰는 다른 팀과 주문이 겹치면 어느 일정을 먼저 잡을 건가요?',
    금전운: '여러 팀이 함께 쓴 운송비를 거래별로 나눠 보면 어느 주문에서 가장 많이 남나요?',
    계약운: '공동으로 진행하던 일이 중단될 경우 이미 쓴 자재비는 누가 부담하기로 했나요?',
    동업운: themes.겁재.question,
  },
  정인: {
    사업운: themes.정인.question,
    금전운: '직원에게 일을 가르친 시간과 이후에 줄어든 재작업 시간을 비교해 보셨나요?',
    계약운: '인수인계 자료와 사용 교육은 납품 범위에 몇 회까지 포함되나요?',
    동업운: '한 사람이 자리를 비울 때 다른 사람이 바로 이어받으려면 어떤 기록이 있어야 하나요?',
  },
  편인: {
    사업운: themes.편인.question,
    금전운: '주문을 받기 전에 해 주는 조사와 진단에 한 달 동안 몇 시간을 쓰나요?',
    계약운: '검토 결과를 전달한 뒤 고객이 새로운 자료를 보내면 재검토 비용은 어떻게 정하나요?',
    동업운: '두 사람이 서로 다른 진단을 내렸을 때 어떤 자료를 보고 최종 판단을 내릴 건가요?',
  },
};

export function yearMatches(y: Year, topic: Topic) {
  return [y.star, y.branchStar].some(star => themes[star].topic === topic);
}

export function topicYears(years: Year[], topic: Topic) {
  return years.filter(y => yearMatches(y, topic));
}

export function yearView(rhythm: OwnerCycle, y: Year, topic: Topic) {
  const stem = themes[y.star], branch = themes[y.branchStar];
  const highlighted = stem.topic === topic ? stem : branch.topic === topic ? branch : null;
  const emphasis = highlighted || stem;
  const other = emphasis === stem ? branch : stem;
  const basis = [stem.topic === topic && '천간 ' + y.star, branch.topic === topic && '지지 본기 ' + y.branchStar].filter(Boolean).join(' · ');
  // 1월 교운은 직전 입춘 연도에 속한다. 교운 시점은 월 단위이므로 2월은 경계로만 표시한다.
  const blocks = rhythm.cycle?.blocks ?? [];
  const change = blocks.find(b => (b.from.m === 1 ? b.from.y - 1 : b.from.y) === y.year);
  const first = emphasis === stem ? y.star : y.branchStar;
  const second = emphasis === stem ? y.branchStar : y.star;
  const asTopic = (star: Star) => ({ ...themes[star], topic, question: questions[star][topic] });
  return { basis, emphasis: asTopic(first), other: other === emphasis ? null : asTopic(second), change };
}
