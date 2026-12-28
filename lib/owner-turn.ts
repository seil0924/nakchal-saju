import 'server-only';
import type {Chart} from './engine';
import type {OwnerCycle} from './owner-cycle';
import type {OwnerConcern} from './owner-concern';
import type {OwnerStage} from './owner-stage';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {ILGAN,stemStar} from './ilgan';
import {yearGanji} from './manse-core';
import {family} from './concern-years';
import {HIDDEN_STEMS} from './saju-interpretation';
import {josa} from './josa';

type Group = (typeof family)[Star];
// 일간에서 본 올해 천간의 십성. 같은 해에도 일간과 질문에 따라 다른 장면으로 읽는다.
const scenes:Record<OwnerConcern,Record<Group,string>>={
  contracts:{
    비겁:'견적은 한 곳에 냈는데, 마지막에 낯선 사람이 조건을 다시 꺼내지는 않던가요?',
    식상:'내가 제안한 방식은 좋다는데 정작 서명할 날짜는 잡히지 않나요?',
    재성:'금액까지 맞췄는데도 상대가 돈을 쓸 수 있는 날은 자꾸 뒤로 밀리나요?',
    관성:'담당자는 된다고 했는데 결재가 한 단계 더 남았다는 말을 자주 들으셨나요?',
    인성:'지난번엔 말 한마디로 되던 일이 이번에는 자료를 몇 번씩 더 내야 하나요?',
  },
  income:{
    비겁:'모두의 몫을 챙기고 나면 정작 내 통장에 남는 금액이 작아지나요?',
    식상:'주문 한 건에 예전보다 손이 더 가는데 받는 값은 그대로인가요?',
    재성:'매출이 커진 달에 오히려 내 돈을 먼저 꺼내는 일이 잦아졌나요?',
    관성:'납품은 끝났는데 검수와 정산 사이에서 돈이 묶여 있나요?',
    인성:'배우고 준비하는 데 쓴 돈이 언제쯤 내 수입으로 돌아올지 궁금하신가요?',
  },
  continue:{
    비겁:'내가 그만두고 싶은 건 이 일일까요, 혼자 빈자리를 메우는 역할일까요?',
    식상:'시작할 때 좋아했던 일보다 손님 부탁을 덤으로 들어주는 시간이 더 길어졌나요?',
    재성:'큰 주문을 받을수록 버텨야 할 기간도 길어져 계속할지 망설여지나요?',
    관성:'손님이 떠나는 일보다 내가 끝까지 책임져야 할 약속이 더 무겁게 느껴지나요?',
    인성:'오래 익힌 솜씨를 두고 떠나려니 그동안 쌓은 세월이 아깝게 느껴지시나요?',
  },
  trust:{
    비겁:'처음엔 반씩 나누자는 말이 쉬웠는데, 시간이 지나니 각자 기억하는 몫이 달라졌나요?',
    식상:'내가 꺼낸 아이디어가 어느새 상대의 약속이 되어 돌아온 적 있나요?',
    재성:'돈이 들어오기 전까지는 몰랐던 차이가 정산하는 날 보였나요?',
    관성:'같이 결정한 일인데 문제가 생기면 내 이름만 남는 느낌이 드시나요?',
    인성:'그분이 해 준 말과 실제 기록에 적힌 내용 사이에 차이가 있나요?',
  },
  expand:{
    비겁:'함께하자는 사람은 늘었는데 누구에게 어디까지 맡길지가 걸리나요?',
    식상:'주문이 두 배가 되면 내 손도 두 배로 바빠질까 봐 망설이시나요?',
    재성:'눈앞에 큰 거래가 보이는데 첫 입금까지 들일 돈이 마음에 걸리나요?',
    관성:'일을 키우면 당장 책임질 사람과 지킬 약속부터 떠오르시나요?',
    인성:'지금까지 쌓아 온 경험을 다른 사람에게 가르쳐도 같은 결과가 날까요?',
  },
  relief:{
    비겁:'다른 사람들 사정까지 헤아리느라 내 걱정을 꺼낼 자리가 없으셨나요?',
    식상:'일이 끝나도 다음에 해 줄 일이 떠올라 마음이 쉬지 못하나요?',
    재성:'입금 약속을 기다리며 먼저 나갈 돈부터 세어 본 날이 많았나요?',
    관성:'누구에게도 미룰 수 없는 책임이 한꺼번에 내게 온 듯한가요?',
    인성:'혼자 오래 생각해도 답이 나지 않아 마음 놓고 사정을 털어놓을 분이 그리운가요?',
  },
  start:{
    비겁:'같이 하자는 사람이 생기고 나서야 혼자서도 시작할 수 있을지 궁금해지셨나요?',
    식상:'주변에서 잘한다고 하는 그 솜씨에 처음으로 값을 붙일 때가 궁금하신가요?',
    재성:'찾는 사람은 보이는데 실제로 돈을 낼 손님이 될지 망설여지나요?',
    관성:'첫 손님에게 어디까지 약속해도 될지가 가장 큰 걱정인가요?',
    인성:'준비는 오래 했는데 언제쯤 내 이름으로 첫 제안을 해도 될까요?',
  },
};
const meaning:Record<Star,string>={
  비견:'내 이름으로 결정하는 힘',겁재:'함께 얻은 몫을 나누는 일',식신:'오래 다져 온 솜씨',상관:'기존 방식을 바꾸는 제안',
  정재:'정해진 몫을 거두는 일',편재:'새 손님과 큰 거래를 만나는 일',정관:'공식적인 약속과 신뢰',편관:'갑자기 맡게 된 책임',
  정인:'나를 받쳐 주는 사람과 문서',편인:'남들이 보지 못한 사정을 읽는 눈',
};
const rhythmLine:Record<Group,string>={
  비겁:'누구와 나란히 설지, 어디부터 내 이름을 걸지가 긴 흐름의 주제예요.',
  식상:'내 손에서 나온 것이 남에게 인정받을 길을 찾는 시기로 읽어요.',
  재성:'인연이 실제 거래로 이어져 내 몫으로 돌아오는 과정을 눈여겨보는 시기예요.',
  관성:'맡은 자리가 커질수록 권한과 책임이 함께 오는지를 보는 시기예요.',
  인성:'오래 배운 것이 내 이름에 대한 신뢰로 돌아오는 과정을 살피는 시기예요.',
};

export function ownerTurn(c:Chart,rhythm:OwnerCycle,topic:OwnerConcern,stage?:OwnerStage,today?:string) {
  const [year,next]=rhythm.years;
  const natal=stemStar(c.dGan,HIDDEN_STEMS[c.mZhi].at(-1)!);
  const group=family[year.star];
  const day=GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
  const intro=stage==='starting' && topic!=='start' && topic!=='relief' ? undefined : scenes[topic][group];
  const before=today && year.year<Number(today.slice(0,4));
  const when=year.year+'년('+year.name+')';
  const lead=(before?'아직 입춘 전이라 ':'')+day+' 일주에 '+when+'의 '+year.star+josa(year.star,'이')+(before?' 이어지고 있어요. ':' 들어와요. ')+meaning[year.star]+josa(meaning[year.star],'을')+' 눈여겨볼 때예요.';
  const prev=stemStar(c.dGan,yearGanji(year.year-1).g);
  const old=prev+'에서 '+year.star+josa(year.star,'으로');
  const difference=family[prev]===group
    ? '같은 '+group+' 안에서도 ‘'+meaning[prev]+'’에 두던 무게가 ‘'+meaning[year.star]+'’ 쪽으로 옮겨갑니다.'
    : '그 전해의 주제가 ‘'+meaning[prev]+'’였다면 이번에는 ‘'+meaning[year.star]+'’ 쪽에 무게가 실려요.';
  const base='태어난 달의 아래 글자 ‘'+ZHI_KO[c.mZhi]+'’의 중심 기운을 '+ILGAN[c.dGan].slug+' 일간에 비춰 보면 '+natal+'입니다. ';
  const root=family[natal]===group
    ? '평소 일터에서 익숙한 ‘'+meaning[natal]+'’'+josa(meaning[natal],'이')+' '+year.name+'년에도 두드러져요.'
    : '평소에는 ‘'+meaning[natal]+'’에 익숙하지만 '+year.name+'년에는 ‘'+meaning[year.star]+'’에도 신경을 쓸 때예요.';
  const cycle=rhythm.cycle;
  const current=cycle?.blocks[cycle.index];
  const long=current
    ? (cycle?.estimated?'출생 시각을 모르는 만큼 경계는 대략으로 봅니다. ':'')+'현재 '+current.ganjiKo+' 대운의 천간은 '+current.star+'입니다. '+rhythmLine[family[current.star]]
    : '';
  // 계약 본문의 연도 비교와 재계약 전망을 되풀이하지 않고 월지와 세운을 연결한다.
  if(topic==='contracts'){
    const ask:Record<Group,string>={
      비겁:'“계약서를 볼 분과 마지막에 서명할 분이 같은가요?” 두 분이라면 각각 무엇을 확인할지 따로 들어 보세요.',
      식상:'“보내 드린 제안에서 꼭 필요한 부분은 어느 쪽인가요?” 먼저 고른 한 가지가 이번 계약의 범위가 됩니다.',
      재성:'“지금 확정할 수 있는 금액은 어디까지인가요?” 예산이 나뉘어 있으면 일을 나눠 받을 여지도 보입니다.',
      관성:'“여기서 승인이 나려면 어떤 서류가 더 필요한가요?” 빠진 조건이 한 가지라면 다음 연락에 그것부터 보내세요.',
      인성:'“비슷한 일을 마친 사례를 한 건 보내 드릴까요?” 상대가 확신을 갖지 못한 부분에 맞춰 보여 주세요.',
    };
    const applied=family[natal]===group?'잘하는 일에 힘이 실릴수록 상대의 사정까지 내가 짐작하기 쉬워요. ':'내가 공을 들이는 곳과 상대가 결정을 미루는 이유가 다를 수 있어요. ';
    return {intro,lead,natal,depth:[base+root,long,applied+ask[group]].filter(Boolean)};
  }
  // 대표 사주의 3년 안에서만 정재·편재를 찾고, 천간과 지지 본기를 구별한다.
  const money=rhythm.years.slice(0,3).flatMap(y=>{
    const visible=family[y.star]==='재성';
    const hidden=family[y.branchStar]==='재성';
    if(!visible&&!hidden)return [];
    const signs=[visible?'천간의 '+y.star:'',hidden?'지지 본기의 '+y.branchStar:''].filter(Boolean);
    return [y.year+'년('+signs.join('·')+')'];
  });
  const wealth=money.length
    ? '재물운을 따로 보면 '+year.year+'년부터 세 해 중 '+money.join(', ')+'에 재성이 보입니다. 정재는 이미 정한 내 몫을 거두는 일, 편재는 새 인연에서 돈이 움직이는 일로 봅니다. 실제로 얼마가 남을지는 지출과 약속한 조건도 함께 보세요.'
    : '세 해의 천간과 지지 본기에서 재성이 앞에 드러나지 않아도 수입이 끊긴다는 뜻은 아닙니다. 첫해에는 ‘'+meaning[year.star]+'’에서 시작한 일이 어떻게 내 몫으로 돌아오는지 살펴보세요.';
  const forward=next.year+'년 입춘부터는 '+next.name+'년의 '+next.star+josa(next.star,'이')+' 들어옵니다. '+(family[next.star]===group
    ? '같은 '+group+' 안에서 초점이 ‘'+meaning[next.star]+'’ 쪽으로 바뀌어요.'
    : '그때는 ‘'+meaning[next.star]+'’ 쪽으로 주제가 달라집니다.');
  return {intro,lead,natal,depth:[base+root,year.year+'년 입춘을 경계로 해의 천간이 일간과 맺는 관계가 '+old+' 바뀌어요. '+difference,long,
    ...(['income','expand','start','continue'].includes(topic)?[wealth]:[]),forward].filter(Boolean)};
}
