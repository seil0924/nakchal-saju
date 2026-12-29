import type {OwnerCycle} from './owner-cycle';
import type {OwnerConcern} from './owner-concern';
import {topicFocus} from './owner-topics';
import type {CatKey} from './report-categories';
import type {VaultItem} from './vault';
import {includedIn,purchaseFor} from './product-access';

export type NextProduct = 'daepyo'|'duo'|'calendar'|'annual'|'decade'|'newyear';
export type NextTip=Partial<Record<NextProduct,{label:string;body:string;needsGender?:boolean;lead?:string;question?:string}>>;
const partners = ['card-partner','ceo-role','bi','ceo'];

// 같은 책에서 남은 고민을 읽을 수 있으므로 다른 조건이나 기간이 필요한 질문만 고른다.
// 형편이 어려운 분에게는 당장 약속된 돈의 날짜부터 무료로 확인할 길만 둔다.
const byConcern:Record<OwnerConcern, NextProduct[]> = {
  contracts:['calendar','annual','duo'],
  income:['calendar','decade','duo'],
  continue:['decade','calendar','annual'],
  trust:['duo','calendar'],
  expand:['newyear','decade','calendar'],
  relief:['calendar'],
  start:['newyear','calendar','duo'],
};
export function suggestedReadings(cat:CatKey,focus?:string,concern?:OwnerConcern,solo=false): NextProduct[] {
  switch(cat) {
    case 'strategy':return solo?['calendar','duo']:['calendar'];
    case 'daepyo':
      if(concern && Object.prototype.hasOwnProperty.call(byConcern,concern)) return byConcern[concern];
      if(partners.includes(focus??'')) return ['duo','calendar','annual'];
      if(focus==='card-growth')return ['decade','newyear','calendar'];
      if(focus==='card-contract')return byConcern.contracts;
      if(focus==='card-money')return byConcern.income;
      return ['decade','calendar','duo','newyear'];
    case 'calendar':return ['daepyo','annual','duo'];
    case 'annual':return ['calendar','duo','daepyo'];
    case 'newyear':return ['calendar','daepyo','duo'];
    case 'decade':return ['newyear','calendar','duo'];
    case 'duo':return ['calendar','daepyo','annual'];
    case 'gunghap':return ['duo','calendar','daepyo'];
    case 'calendar_year':case 'sajeong':case 'bigyo':return ['daepyo','annual','duo'];
    case 'daeun':return ['daepyo','calendar'];
    case 'balju':case 'ijeon':return ['calendar','daepyo'];
  }
}
export function nextChoices(cat:CatKey,focus:string|undefined,items:VaultItem[],concern?:OwnerConcern,
  {continuedFrom,today,solo,catalogVersion}:{continuedFrom?:CatKey;today?:string;solo?:boolean;catalogVersion?:2}={}) {
  // 저장소가 막힌 브라우저도 직전에 읽은 상품을 다시 권하지 않는다.
  // continuedFrom은 추천을 줄이는 데만 쓰며 구매 여부를 증명하지 않는다.
  const legacyOwner=cat==='daepyo'&&catalogVersion!==2;
  return suggestedReadings(cat,focus,concern,solo).filter(c=>
    !(c==='newyear' && today && today>'2027-12-31') &&
    !includedIn(c,cat,{solo,legacyOwner}) && !includedIn(c,continuedFrom) && !purchaseFor(c,items));
}
// 책 안에서 성별을 선택하는 경우도 있어, 실제로 읽은 대운 표에서만 시점을 가져온다.
export function nextTurningPoint(rhythm?:OwnerCycle) {
  const cycle=rhythm?.cycle;
  if(!cycle||cycle.finished||cycle.index<0)return;
  const current=cycle.blocks[cycle.index],next=cycle.blocks[cycle.index+1];
  if(!current||!next)return;
  const when=cycle.estimated?next.from.y+'년 전후':next.from.y+'년 '+next.from.m+'월 무렵';
  return when+'에 '+current.ganjiKo+' 대운에서 '+next.ganjiKo+' 대운으로 넘어갑니다. 다음 대운의 천간에서 읽는 주제는 ‘'+next.title+'’입니다.';
}
function nextTopic(source:CatKey) {
  return source==='duo'||source==='gunghap'?'partner':
    source==='calendar'||source==='annual'||source==='newyear'?'money':'business';
}
export function nextFocus(source:CatKey) {
  return topicFocus(nextTopic(source));
}
export function nextOffer(source:CatKey,cat:NextProduct,focus?:string,concern?:OwnerConcern) {
  const people=source==='duo'||source==='gunghap';
  const owner=source==='daepyo'||source==='strategy';
  switch(cat) {
    case 'calendar':return {
      option:'가까운 날짜', action:'기본 달력 무료로 보기',
      question:concern==='relief'?'입금 약속을 언제 확인하면 좋을까요?':
        concern==='trust'||people?'둘이 합의한 조건을 언제 거래처에 전할까요?':
        concern==='income'||focus==='card-money'?'잔금 이야기는 언제 꺼내면 좋을까요?':
        concern==='contracts'||focus==='card-contract'?'견적을 보내는 날과 서명하는 날, 어떻게 나눌까요?':
        concern==='start'?'첫 제안은 언제 건네면 좋을까요?':
        '다음 견적은 언제 보내면 좋을까요?',
      difference:'오늘부터 7일간의 업무 요약과 30일 기본 달력을 무료로 봅니다. 정해진 마감과 입금일을 우선하세요.',
      extra:'30일 안에 견적·서명·수금과 투찰에 쓸 날을 고르고, 연간 일정표와 후보일 비교까지 함께 봐요.',
    };
    case 'duo':return {
      option:'동업자와의 궁합',action:'두 사람의 기본 궁합 무료로 보기',
      question:concern==='trust'?'한 사람이 결정을 내린 뒤, 다른 쪽은 무슨 말부터 듣고 싶을까요?':
        '일은 반반 했는데, 돈은 한 사람이 먼저 냈다면요?',
      difference:source==='gunghap'?'기본 궁합과 겹치는 부분이 있어요. 두 분이 다르게 판단할 일을 한 가지 먼저 살펴봐요.':
        '상대의 생일을 더해 두 사람이 다르게 판단할 일을 살펴봐요. 사주로 상대의 신뢰성을 단정할 수는 없어요.',
      extra:'외주비와 보수를 나누는 금액 예시, 중요한 결정을 함께 내리는 방법과 두 사람의 3년 흐름을 읽어요.',
    };
    case 'annual':return {
      option:'한 해 계획', action:'이번 절기월의 흐름 무료로 보기',
      question:concern==='contracts'?'신규 제안과 재계약, 어느 달에 무엇부터 준비할까요?':
        '사람을 더 쓰기 전에 어느 달 지출부터 살필까요?',
      difference:owner?'열두 달의 큰 흐름은 방금 읽은 사업 수첩에 있어요. 월별 계획까지 필요하면 첫 달을 읽어 보세요.':
        '이번 절기월의 기운과 먼저 점검할 일을 읽어 보세요.',
      extra:'이번 절기월부터 12개월의 사례와 질문 48개, 양력 2027년 신년 풀이를 함께 읽어요.',
    };
    case 'newyear':return {
      option:'2027년 신년운',action:'2027년 1·2월 무료로 보기',
      question:concern==='start'?'2027년에 첫 손님을 맞는다면 어디에 힘을 실을까요?':
        concern==='expand'?'2027년에는 새 거래처를 늘릴까요, 단골을 더 챙길까요?':
        '2026년과 2027년, 내게 들어오는 일은 어떻게 달라질까요?',
      difference:'사주에서 한 해가 바뀌는 입춘을 사이에 두고 2027년 1월과 2월을 비교해요.',
      extra:'정미년의 3~12월을 읽고, 이번 절기월부터 열두 달의 거래 사례와 질문 48개까지 함께 봐요.',
    };
    case 'decade':return {
      option:'앞으로 10년',action:'올해의 재물운 무료로 보기',
      question:concern==='continue'?'지금 하는 일로 오래 벌려면, 언제 힘을 덜어야 할까요?':
        concern==='expand'?'규모를 키우는 해와 돈을 모으는 해가 다를까요?':
        '돈이 많이 들어오는 해와 손에 남는 해는 어떻게 다를까요?',
      difference:(owner?'가까운 3년은 방금 읽은 책에도 있어요. ':
        source==='daeun'?'회사의 설립일에서 대표님 개인의 사주로 옮겨 갈게요. ':'')+
        '내 사주가 재물을 만나는 방식과 입춘 기준 올해의 흐름부터 살펴봐요.',
      extra:'대표 사주의 일곱 고민과 10년 재물운을 한 권에서 읽고, 대운이 바뀔 때 무엇을 달리할지 짚어요.',
    };
    case 'daepyo':return {
      option:'내 사업과 돈',action:'대표 사주 기본 풀이 무료로 보기',
      question:people?'동업할 때 내가 끝까지 맡아야 할 일은 뭘까요?':nextFocus(source)==='card-money'?'일한 만큼 내 손에 돈이 남으려면 무엇부터 살필까요?':'내가 잘하는 일 중 무엇을 사업으로 키울까요?',
      difference:people?'이번에는 대표 한 분의 사주에서 출발해요.':'타고난 기질에서 사업의 강점과 돈이 새기 쉬운 곳을 살펴봐요.',
      extra:'사업·금전·계약·동업운과 닮은 사업가, 일곱 고민의 답과 10년 재물운을 한 권에서 읽어요.',
    };
  }
}
