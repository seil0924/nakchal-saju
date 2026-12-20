import 'server-only';
import type { Chart } from './engine';
import { interpretChart, type GROUPS } from './saju-interpretation';
import { cardScene } from './owner-reading';
import { judgeSajang } from './sajang';
import type { Star } from './siksin';

// 실제 단가나 수익 전망이 아니다. 각 유형에서 빠뜨리기 쉬운 시간을 가상의 거래에 대입한다.
const scenarios = {
  비겁: { scope:'팀 간 조율과 인수인계', job:'두 팀이 맡은 현장 운영', work:'팀별 일정 조율과 인수인계', notes:'다른 팀에 지급할 돈은 직접비에, 대표님이 직접 조율하는 시간은 작업 시간에 넣어 보세요.', fee:2400000, cost:1600000, hours:16, extra:4 },
  식상: { scope:'시안 추가 수정', job:'첫 시안과 세 번의 수정', work:'시안을 보낸 뒤 추가로 수정한 시간', notes:'첫 시안에 두 시간, 수정 한 번에 한 시간씩 걸린 상황이에요. 수정 횟수가 늘어날 때를 비교해 보세요.', fee:300000, cost:60000, hours:2, extra:3 },
  재성: { scope:'공급처 변경과 재배송 조율', job:'자재 구매 대행 한 건', work:'공급처 변경과 재배송 조율', notes:'업체에 낼 자재비와 운송비는 직접비에 넣으세요. 돈이 들어오기까지 버텨야 하는 기간은 별도로 확인하세요.', fee:3500000, cost:2900000, hours:12, extra:3 },
  관성: { scope:'검수 자료 보완과 재방문', job:'납품 검사와 재방문', work:'검수 자료 보완과 현장 재방문', notes:'이동에 쓴 시간과 대기 시간을 더해 보세요. 재방문 교통비가 있다면 직접비에도 반영하세요.', fee:960000, cost:240000, hours:12, extra:6 },
  인성: { scope:'자료 조사와 추가 회의', job:'착공 전 도면 검토', work:'추가 자료 조사와 검토 회의', notes:'고객에게 설명한 시간 외에 자료를 읽고 대조한 시간도 함께 적어 보세요.', fee:720000, cost:120000, hours:6, extra:4 },
} satisfies Record<typeof GROUPS[number], { scope:string; job:string; work:string; notes:string; fee:number; cost:number; hours:number; extra:number }>;

const nextStep: Record<Star,string> = {
  비견:'비슷한 일을 맡은 동료의 기록과 비교해 대표님만 직접 해야 하는 시간을 구분해 보세요.',
  겁재:'함께 쓴 비용을 먼저 정산한 뒤, 남은 금액을 나누는 기준을 정해 보세요.',
  식신:'주문마다 반복되는 작업은 기본 단가에 포함할 횟수를 적어 보세요.',
  상관:'처음 약속한 일과 나중에 제안한 개선안을 견적서에서 두 줄로 나눠 보세요.',
  편재:'거래 건수를 늘리기 전에 추가 작업까지 포함한 한 건의 시간을 일정표에 넣어 보세요.',
  정재:'같은 고객의 지난 세 건에서 반복된 추가 작업을 다음 갱신 금액에 반영할지 살펴보세요.',
  편관:'급행 요청을 받았을 때 밀리는 다른 일의 시간을 따로 계산해 보세요.',
  정관:'담당자에게 어떤 자료가 있어야 검수가 끝나는지 물어 재작업 시간을 줄여 보세요.',
  편인:'답을 더 찾기 전에 조사할 범위와 중단할 시점을 고객과 먼저 합의해 보세요.',
  정인:'처음 설명할 때 만든 안내서를 다음 주문에도 쓸 수 있다면 두 번째 작업 시간과 비교해 보세요.',
};

export function quoteExample(chart: Chart) {
  const reading = interpretChart(chart);
  const { group } = cardScene(reading, judgeSajang(chart).type.group);
  return { ...scenarios[group], group, monthStar:reading.monthStar, nextStep:nextStep[reading.monthStar] };
}
export type QuoteExample = ReturnType<typeof quoteExample>;
