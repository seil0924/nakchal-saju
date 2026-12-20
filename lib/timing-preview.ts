import 'server-only';
import type {OwnerCycle} from './owner-cycle';
import type {OwnerStage} from './owner-stage';
import type {Star} from './siksin';
import {josa} from './josa';

export type TimingPreview = { headline:string; detail:string; question:string };

export const isWealth = (star:Star):star is '편재'|'정재' => star==='편재' || star==='정재';

// 첫 화면과 책에서 같은 해를 짚는다. 두 글자에 재성이 함께 보이는 해가 없으면 첫 재성 연도.
export function wealthYears(years:OwnerCycle['years']) {
  const recent=years.filter(y=>isWealth(y.star)||isWealth(y.branchStar));
  const point=recent.find(y=>isWealth(y.star)&&isWealth(y.branchStar))??recent[0];
  // 여덟 해에 재성이 없을 때는 수입으로 이을 수 있는 기술과 제안(식상)을 짚는다.
  const work=point?undefined:years.find(y=>y.star==='식신'||y.star==='상관');
  return {recent,point,work};
}

const clue:Record<Star,string>={
  비견:'내 이름을 걸고 결정하는 힘',
  겁재:'동료와 나누는 기회와 몫',
  식신:'손님이 다시 찾게 하는 솜씨',
  상관:'기존 방식을 바꿔 제안하는 힘',
  정인:'경력과 실적에서 오는 신뢰',
  편인:'남들이 놓친 문제를 알아보는 눈',
  정관:'계약으로 정해지는 권한과 책임',
  편관:'어려운 일을 맡을 때 따르는 부담',
  편재:'새 판로에서 생기는 수입',
  정재:'단골에게서 꾸준히 들어오는 돈',
};

type Topic = 'business'|'partner'|'contract'|'role'|'money'|'growth';
function topicOf(id?:string):Topic {
  switch(id) {
    case 'card-partner': case 'bi': return 'partner';
    case 'card-contract': case 'gwan': return 'contract';
    case 'ceo-role': case 'ceo': return 'role';
    case 'card-money': case 'jae': return 'money';
    case 'card-growth': return 'growth';
    default: return 'business';
  }
}

// 같은 해라도 계약을 묻는 분과 직원을 늘릴지 묻는 분이 살펴볼 대목은 다르다.
// 세 해 안에 보이는 십성 중 아래 순서대로 하나를 고른다. 재성은 8년 표를 먼저 본다.
type Prompt = {
  choices:[star:Star,headline:string,meaning?:string][];
  fallback:string;
  starting:string;
  running:string;
};
const prompts:Record<Topic,Prompt>={
  business:{
    choices:[
      ['식신','손님이 다시 찾는 이유'],
      ['상관','손님에게 먼저 제안할 일'],
      ['정인','소개로 이어지는 신뢰'],
      ['편인','남다른 안목이 값이 되는 일'],
    ],
    fallback:'내 이름을 걸고 키울 일',
    starting:'첫 손님에게 어떤 일부터 제안할까요?',
    running:'이 시기에 어떤 일부터 키우면 좋을까요?',
  },
  partner:{
    choices:[
      ['겁재','함께 번 돈을 나누는 기준','동료와 나눌 기회와 몫'],
      ['비견','대등한 동업자를 만났을 때','나와 나란히 일하는 동료'],
      ['정관','동업할 때 정해 둘 약속','동업자와 약속한 역할과 책임'],
    ],
    fallback:'함께 일할 사람을 고를 때',
    starting:'동업을 정하기 전에 누구와 무슨 일을 해 볼까요?',
    running:'누구에게 어디까지 맡기고 어떤 결정은 직접 할까요?',
  },
  contract:{
    choices:[
      ['정관','계약서에 담아야 할 책임','서로 지켜야 할 계약상의 책임'],
      ['편관','급한 일을 맡기 전의 약속','빠듯한 납기처럼 감당할 부담이 큰 약속'],
      ['정인','계약 전에 신뢰를 얻는 법','경력과 실적을 확인해 주는 문서'],
      ['상관','익숙한 계약을 바꿀 때','기존 조건을 바꿔 제안하는 힘'],
    ],
    fallback:'계약 전에 짚어 볼 약속',
    starting:'첫 계약에 어떤 조건을 미리 적어 둘까요?',
    running:'재계약할 때 어떤 약속부터 바꿔야 할까요?',
  },
  role:{
    choices:[
      ['비견','대표가 직접 결정할 일','결정권을 직접 쥐려는 마음'],
      ['편관','큰 책임을 맡게 된다면','어려운 일에 앞장서는 책임감'],
      ['정관','대표가 없어도 지킬 기준','누가 맡아도 지킬 수 있는 원칙'],
      ['겁재','동료와 나누는 결정권','동료와 기회를 나누고 경쟁하는 관계'],
    ],
    fallback:'대표가 힘을 쓸 자리',
    starting:'처음부터 내가 직접 맡을 일은 무엇일까요?',
    running:'대표가 자리를 비울 때 남겨 둘 기준은 무엇일까요?',
  },
  money:{
    choices:[
      ['편재','새 판로에서 생기는 돈'],
      ['정재','단골 매출에서 남는 몫'],
      ['식신','솜씨를 단골 매출로 잇는 법'],
      ['상관','새 제안에 값을 매기는 법'],
    ],
    fallback:'손에 남는 돈을 가르는 조건',
    starting:'첫 매출을 다음 주문으로 이으려면 무엇부터 살필까요?',
    running:'새 거래와 단골 매출 중 어느 쪽에 더 주목할까요?',
  },
  growth:{
    choices:[
      ['식신','주문이 겹칠 때 살펴볼 일','같은 품질로 주문을 거듭 소화하는 힘'],
      ['편재','새 거래처를 늘릴 때','새로운 손님을 만나 넓어지는 판로'],
      ['정재','직원을 뽑기 전 따져 볼 돈','매달 고정비를 받쳐 줄 꾸준한 수입'],
      ['비견','한 사람을 더 들인다면','나와 나란히 일할 동료'],
    ],
    fallback:'규모를 늘리기 전 따져 볼 일',
    starting:'첫 직원을 뽑기 전에 무엇을 확인할까요?',
    running:'사람을 더 뽑을 때와 일을 줄일 때를 어떻게 나눌까요?',
  },
};

// 무료 화면과 첫 장의 답변이 같은 단서에서 출발한다.
// 생시가 없으면 추정 교운월을 강조하지 않고 연운을 읽는다.
export function timingAnchor(rhythm:OwnerCycle,focusId?:string):{year:number; star:Star; month?:number} {
  const {cycle,years}=rhythm;
  const topic=topicOf(focusId);
  if(topic==='business' && cycle && !cycle.estimated && !cycle.finished && cycle.index>=0) {
    const next=cycle.blocks[cycle.index+1];
    if(next) return {year:next.from.y,month:next.from.m,star:next.star};
  }
  if(topic==='money') {
    const {point,work}=wealthYears(years);
    if(point)return {year:point.year,star:isWealth(point.star)?point.star:point.branchStar};
    if(work)return {year:work.year,star:work.star};
  }
  const firstThree=years.slice(0,3);
  for(const [star] of prompts[topic].choices) {
    const y=firstThree.find(y=>y.star===star||y.branchStar===star);
    if(y)return {year:y.year,star};
  }
  return {year:firstThree[0].year,star:firstThree[0].star};
}

export function timingPreview(rhythm:OwnerCycle,focusId?:string,stage?:OwnerStage):TimingPreview {
  const {year,month,star}=timingAnchor(rhythm,focusId);
  const topic=topicOf(focusId);
  const prompt=prompts[topic];
  const question=prompt[stage??'running'];
  const choice=prompt.choices.find(([s])=>s===star);
  const headline=year+'년, '+(choice?.[1]??prompt.fallback);
  const meaning=choice?.[2]??clue[star];
  const hint=meaning+josa(meaning,'을')+' 뜻해요.';
  if(month && rhythm.cycle) {
    const next=rhythm.cycle.blocks[rhythm.cycle.index+1];
    return {
      headline:year+'년 '+month+'월 무렵, 대운의 전환점',
      detail:next.ganjiKo+' 대운의 '+star+josa(star,'은')+' '+hint,
      question,
    };
  }

  const y=rhythm.years.find(y=>y.year===year)!;
  const {name,branchStar}=y;
  if(topic==='money' && isWealth(y.star) && isWealth(branchStar)) {
    return {
      headline:star===branchStar?headline:year+'년, 두 갈래의 재물운이 만나는 해',
      detail:star===branchStar
        ? name+'년의 두 글자 모두 '+clue[star]+josa(clue[star],'을')+' 뜻하는 '+star+'로 읽어요.'
        : name+'년에는 새 거래에서 오는 편재와 단골에게서 꾸준히 들어오는 정재가 함께 보여요.',
      question,
    };
  }

  const letter=name[star===y.star?0:1];
  return {
    headline,
    detail:name+'년의 ‘'+letter+'’'+josa(letter,'은')+' 대표님에게 '+star+'입니다. '+hint,
    question,
  };
}
