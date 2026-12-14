import 'server-only';
import type { Chart } from './engine';
import { monthsOf, yearGanji } from './saeun-ilgan';
import { stemStar } from './ilgan';
import { GAN_KO, ZHI_KO, type Star } from './siksin';
import { HIDDEN_STEMS } from './saju-interpretation';
import { GAN, ZHI } from './manse-core';

// 회계월이 아닌 절기월. 홈의 monthNow와 같은 한국 절입일 기준을 쓴다.
// 천문 계산 결과만 보관한다. 명식이나 조회 정보는 캐시에 넣지 않는다.
let cache: { year: number; spans: ReturnType<typeof monthsOf> } | undefined;
function spansFor(year:number) {
  if (cache?.year !== year) cache = { year, spans:[year-1,year,year+1].flatMap(monthsOf) };
  return cache.spans;
}

const themes: Record<Star, [string,string,string]> = {
  비견:['내 기준','직접 판단하고 밀고 나가는 힘','담당자 둘이 같은 일을 승인하느라 시간이 더 걸리는 곳'],
  겁재:['공동 비용','한정된 자원을 함께 쓰고 나누는 문제','여러 팀이 같이 쓰는 장비나 사람의 비용을 누가 먼저 내는지'],
  식신:['반복 주문','익숙한 기술을 다듬어 꾸준히 내놓는 힘','첫 작업과 같은 비용을 청구하지만 매번 추가로 맡는 일'],
  상관:['개선 제안','익숙한 절차를 바꾸고 더 나은 방식을 보여 주는 힘','좋은 뜻으로 바꾼 사양이 검수 기준과 어긋나는 부분'],
  편재:['새 거래','새로운 거래처나 유통 경로를 발견하는 감각','첫 입금 전에 현금이 가장 많이 묶이는 시점'],
  정재:['정기 수입','약속한 대가를 제때 받고 관리하는 일','입금 예정일과 실제 입금일의 차이'],
  편관:['급한 일정','압박 속에서 우선순위를 정하는 힘','긴급 요청 한 건 때문에 밀려날 기존 약속'],
  정관:['검수 기준','공식적인 약속과 책임을 지키는 힘','최종 승인자가 바뀌어도 그대로 통할 완료 기준'],
  편인:['사전 진단','남들이 놓친 변수를 먼저 찾아내는 시선','추가 조사가 실제 결정을 바꿀 수 있는 지점'],
  정인:['인수인계','배운 것을 기록하고 전하는 힘','대표가 빠져도 다음 사람이 이어갈 수 있도록 남겨야 할 기록'],
};

// 한 달의 같은 기운도 대표가 앞둔 결정에 따라 다른 예시로 옮긴다.
const applications: Record<Star, { business:string; money:string; contract:string; partner:string }> = {
  비견:{
    business:'대표가 직접 처리한 주문 한 건을 고르세요. 고객이 다시 찾은 이유가 대표의 판단인지, 누구나 재현할 수 있는 품질인지 물어보세요.',
    money:'내가 직접 처리해 외주비가 들지 않았던 거래에 내 작업 시간도 원가로 넣어 보세요. 다른 사람에게 맡겨도 남는 금액이 보입니다.',
    contract:'“담당자 두 분의 요청이 다를 때 어느 분의 확인을 최종 승인으로 보면 될까요?” 답변을 받은 한 사람을 발주서에 적어 두세요.',
    partner:'한 사람이 가격을 정하면 다른 사람은 납기를 확인하는 방식으로 한 건만 나눠 보세요. 의견이 다를 때 최종 판단을 맡을 사람도 정하세요.',
  },
  겁재:{
    business:'공동으로 받은 주문 하나를 단독으로 처리할 때와 비교해 보세요. 추가로 받은 일감에서 조율에 든 시간까지 빼야 함께 일할 이유가 보입니다.',
    money:'공동비를 절반씩 낸 경우와 실제 사용 시간대로 나눈 경우를 두 줄로 비교하세요. 차이가 가장 큰 비용부터 정산 기준을 맞추면 됩니다.',
    contract:'“중간에 작업이 멈추면 이미 발주한 자재와 취소 수수료는 어떻게 나눌까요?” 되돌릴 수 없는 지출이 생기기 전에 물어보세요.',
    partner:'공동 지출 한 건으로 먼저 연습해 보세요. 선결제한 돈을 돌려주는 날과 남은 이익을 나누는 날을 따로 정하면 분배 기준이 또렷해져요.',
  },
  식신:{
    business:'지난 주문 세 건에서 똑같이 해 준 일을 묶어 기본 상품으로 적어 보세요. 매번 다른 작업 한 가지는 선택 항목으로 빼고 첫 반응을 살펴보세요.',
    money:'반복 납품에서 포장과 배송 준비에 걸리는 시간을 재 보세요. 한 건당 10분이면 서른 건에서 다섯 시간이 단가 밖으로 빠질 수 있어요.',
    contract:'“처음 승인한 샘플에서 어떤 차이까지 같은 사양으로 볼까요?” 재주문 때도 쓸 사진 한 장과 허용 범위를 남겨 보세요.',
    partner:'같은 주문을 서로 한 번씩 맡아 보세요. 소요 시간과 반품 사유를 나란히 놓으면 누가 어느 공정을 맡을지 구체적으로 정할 수 있어요.',
  },
  상관:{
    business:'고객에게 기존 방식과 개선안을 나란히 보여 주세요. “어떤 점이 좋아요?”보다 “어느 쪽에 얼마를 더 낼 수 있나요?”라는 질문이 상품화에 도움이 돼요.',
    money:'내가 먼저 제안해 추가한 개선 작업만 따로 합산해 보세요. 처음 견적에 없던 시간을 다음 견적에서는 선택 비용으로 제시해 보세요.',
    contract:'“새 방식으로 바꾸면 기존 합격 기준도 같이 바뀌나요?” 바뀐 사양과 단가, 일정을 한 문서에 모아 확인을 받으세요.',
    partner:'아이디어를 낸 사람과 현장에서 시험할 사람을 정해 보세요. 첫 실험은 기한과 비용 한도를 먼저 정하고 결과를 함께 확인하세요.',
  },
  편재:{
    business:'새 판로에서 가장 작은 주문 한 건으로 시작해 보세요. 기존 거래보다 문의가 많아도 반품과 상담을 감당할 수 있는지 먼저 확인하세요.',
    money:'발주일, 자재비 지급일, 첫 입금일을 달력에 찍어 보세요. 입금 전 잔액이 가장 낮은 날의 부족액이 선금 협의의 출발점입니다.',
    contract:'“처음에는 소량으로 납품하고 검수가 끝난 뒤 다음 물량을 정할까요?” 첫 거래에서 추가 발주가 확정되는 조건을 분리해 보세요.',
    partner:'새 고객을 소개받았다면 첫 거래와 재주문 때의 몫을 각각 정하세요. 이후 상담과 반품 책임까지 맡은 사람의 시간을 포함해 보세요.',
  },
  정재:{
    business:'꾸준히 연락하는 고객 한 명에게 다음 달에도 필요한 일만 물어보세요. 일정과 범위가 일정하다면 정기 관리 상품을 시험해 볼 수 있어요.',
    money:'최근 세 건에서 대금이 늦어진 원인을 청구 지연과 거래처 지급 지연으로 나눠 보세요. 내가 먼저 줄일 수 있는 날짜가 드러납니다.',
    contract:'“검수 후 30일은 어느 서류가 접수된 날부터 셀까요?” 이번 납품일을 넣어 계산한 지급 예정일을 서로 확인해 보세요.',
    partner:'매달 일정하게 받는 보수와 이익이 남았을 때만 나누는 돈을 구분하세요. 매출이 적은 달의 지급 순서를 미리 적어 보세요.',
  },
  편관:{
    business:'급한 주문을 한 건 더 넣었을 때 밀리는 작업을 일정표에서 찾아보세요. 먼저 약속한 납기를 지킬 수 있는 범위까지만 새 일정을 제시하세요.',
    money:'급행료에서 야간 인건비와 빠른 배송비를 빼 보세요. 기존 주문을 미룰 때 드는 비용까지 포함한 뒤 평소 거래와 비교하세요.',
    contract:'“착수에 필요한 자료가 이틀 늦어지면 납기와 지연 책임도 조정되나요?” 실제 일정을 넣어 양쪽의 답을 맞춰 보세요.',
    partner:'현장에서 급하게 외주가 필요할 때 혼자 승인할 금액과 두 사람이 함께 승인할 금액을 정하세요. 연락이 닿지 않을 때의 대안도 필요합니다.',
  },
  정관:{
    business:'고객이 계약 전에 반복해서 요청한 증빙을 세어 보세요. 자격, 납품 실적, 품질 기록 중 다음 제안서 첫 장에 넣을 근거가 보입니다.',
    money:'일은 끝났지만 청구하지 못한 거래를 한 건 고르세요. 미제출 서류와 승인 담당자를 확인하면 입금 전에 풀어야 할 일이 보입니다.',
    contract:'“완료로 인정하는 결과물, 확인할 사람, 답변 기한을 함께 적어도 될까요?” 마지막 검수에서 의견이 갈렸던 부분부터 적으세요.',
    partner:'외부에 가격을 약속할 권한과 비용을 집행할 권한을 나눠 보세요. 한쪽이 자리를 비울 때 대신 서명할 범위도 확인하세요.',
  },
  편인:{
    business:'고객이 큰 주문 전에 고민하는 질문 하나를 골라 짧은 진단으로 제안해 보세요. 조사보다 그 답으로 고객이 내릴 결정부터 정하세요.',
    money:'무료 상담 뒤 조사에 쓴 시간을 한 주만 적어 보세요. 답을 찾는 데 시간이 오래 걸린 질문은 별도 진단료를 받을 후보입니다.',
    contract:'“검토 대상은 오늘 받은 자료까지인가요? 이후 추가 자료는 새 검토로 볼까요?” 기준이 되는 파일의 날짜와 버전을 함께 적으세요.',
    partner:'서로 다른 예상이 나오면 어느 자료를 보면 판단을 바꿀지 먼저 정하세요. 같은 근거를 보고도 다를 때는 작은 시험 한 번으로 확인하세요.',
  },
  정인:{
    business:'가장 자주 설명하는 작업을 한 장으로 만들어 고객에게 건네 보세요. 안내서로 해결되지 않는 질문이 다음 교육 상품의 주제입니다.',
    money:'신규 직원 교육에 쓴 시간과 교육 뒤 줄어든 재작업 시간을 비교하세요. 교육을 한 번 더 할지, 안내서를 보완할지 판단할 근거가 됩니다.',
    contract:'“납품 뒤 교육과 인수인계는 몇 회까지 포함할까요?” 자료 전달, 현장 설명, 추가 문의를 나눠 각각 끝나는 시점을 적으세요.',
    partner:'하루 동안 서로의 업무를 대신 맡아 보세요. 중간에 다시 전화해야 했던 질문만 추려 다음 인수인계 문서에 넣어 보세요.',
  },
};

const terms = ['대설','소한','입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동'];
const iso = (ms:number) => new Date(ms).toISOString().slice(0,10);

export function decisionMonths(chart:Chart, today:string) {
  const day = Date.parse(today+'T00:00:00Z');
  const spans = spansFor(new Date(day).getUTCFullYear());
  const start = spans.findIndex(s => s.start <= day && s.end >= day);
  if (start < 0 || start + 12 > spans.length) throw new Error('달력 기준일을 확인해 주세요.');
  return spans.slice(start,start+12).map(m => {
    const star = stemStar(chart.dGan,m.g);
    const branch = stemStar(chart.dGan,HIDDEN_STEMS[m.z].at(-1)!);
    // 소한은 양력 1월이지만 앞선 입춘 연도에 든다.
    const year = new Date(m.start).getUTCFullYear() - Number(m.z === 1);
    const annual = stemStar(chart.dGan,yearGanji(year).g);
    const [title,meaning] = themes[star];
    const relation = m.z === chart.dZhi ? '같은 지지' : (m.z+chart.dZhi)%12 === 1 ? '육합' : Math.abs(m.z-chart.dZhi) === 6 ? '충' : null;
    return {
      from:iso(m.start), to:iso(m.end), term:terms[m.z], name:GAN_KO[m.g]+ZHI_KO[m.z], hanja:GAN[m.g]+ZHI[m.z],
      day:GAN_KO[chart.dGan], dayBranch:ZHI_KO[chart.dZhi], branchName:ZHI_KO[m.z], relation,
      title, star, branch, meaning, check:themes[branch][2], actions:applications[star],
      year, annual, annualTitle:themes[annual][0],
    };
  });
}
export type DecisionMonths = ReturnType<typeof decisionMonths>;
