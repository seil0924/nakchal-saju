import type {CatKey} from './report-categories';
import type {VaultItem} from './vault';
import {purchaseFor} from './product-access';

export type NextProduct = 'daepyo'|'duo'|'calendar'|'annual';
export type NextTip=Partial<Record<NextProduct,{label:string;body:string}>>;
const partners = ['card-partner','ceo-role','bi','ceo'];
export function suggestedReadings(cat:CatKey,focus?:string): NextProduct[] {
  // 종합 상품에 이미 든 세 권은 다시 제안하지 않는다.
  switch(cat) {
    case 'strategy':return ['calendar'];
    case 'daepyo':return partners.includes(focus??'') ? ['duo','calendar','annual'] : ['calendar','duo','annual'];
    case 'calendar':return ['daepyo','annual','duo'];
    case 'annual':return ['calendar','duo','daepyo'];
    case 'duo':return ['calendar','daepyo','annual'];
    case 'gunghap':return ['duo','calendar','daepyo'];
    case 'calendar_year':return ['calendar','daepyo','duo'];
    case 'daeun':return ['daepyo','calendar','duo'];
    case 'balju':case 'sajeong':case 'bigyo':case 'ijeon':return ['calendar','daepyo'];
  }
}
export function nextChoices(cat:CatKey,focus:string|undefined,items:VaultItem[]) {
  return suggestedReadings(cat,focus).filter(c=>!purchaseFor(c,items));
}
export function nextFocus(source:CatKey) {
  return source==='duo'||source==='gunghap'?'card-partner':source==='calendar'||source==='annual'?'card-money':'card-business';
}
export function nextOffer(source:CatKey,cat:NextProduct,focus?:string) {
  const people=source==='duo'||source==='gunghap';
  switch(cat) {
    case 'calendar':return {
      option:'가까운 날짜', action:'오늘부터 7일 무료로 보기',
      question: focus==='card-money'?'잔금 이야기는 언제 꺼내면 좋을까요?':
        people?'둘이 합의한 조건을 언제 거래처에 전할까요?':
        focus==='card-contract'?'견적을 보내는 날과 서명하는 날, 어떻게 나눌까요?':
        '다음 견적은 언제 보내면 좋을까요?',
      difference:source==='daepyo'||source==='strategy'||source==='annual'?
        '월별 흐름에서 하루 단위로 좁혀 볼게요.':'대표님 사주로 가까운 일주일을 먼저 짚어 볼게요.',
      extra:'30일 안에 견적·서명·수금에 쓸 날짜를 하나씩 고르고, 대체일과 거래처에 건넬 말까지 짚어요.',
    };
    case 'duo':return {
      option:'동업자와의 궁합',action:'두 사람의 기본 궁합 무료로 보기',
      question:'일은 반반 했는데, 돈은 한 사람이 먼저 냈다면요?',
      difference:source==='gunghap'?'기본 궁합과 겹치는 부분이 있어요. 두 분의 정산과 결정권을 따로 살펴봅니다.':
        '동업 상대의 생일을 더해 두 분이 다르게 판단할 대목을 짚어 봐요.',
      extra:'외주비를 먼저 뺄지 보수를 먼저 줄지, 실제 금액을 넣은 사례와 두 사람의 3년 흐름을 비교해요.',
    };
    case 'annual':return {
      option:'한 해 계획', action:'한 해의 기본 흐름 무료로 보기',
      question:'사람을 더 쓰기 전에 어느 달 지출부터 살필까요?',
      difference:source==='daepyo'?'열두 달의 큰 흐름은 이미 사업 수첩에 있어요. 월별 계획까지 세울 때만 이어 보세요.':'이번 절기월부터 12개월을 살펴봐요.',
      extra:'사업·금전·계약·동업별 월간 질문 48개와 석 달마다 계획을 조정할 기준을 담았어요.',
    };
    case 'daepyo':return {
      option:'내 사업과 돈',action:'대표 사주 기본 풀이 무료로 보기',
      question:people?'동업할 때 내가 끝까지 맡아야 할 일은 뭘까요?':nextFocus(source)==='card-money'?'왜 매출이 늘어도 손에 남는 돈은 비슷할까요?':'내가 잘하는 일 중 무엇을 사업으로 키울까요?',
      difference:people?'이번에는 대표 한 분의 사주에서 출발해요.':'타고난 기질에서 사업의 강점과 돈이 새기 쉬운 곳을 살펴봐요.',
      extra:'사업·금전·계약·동업운과 재물이 움직이는 시기, 닮은 사업가의 사례를 여덟 장에 담았어요.',
    };
  }
}
