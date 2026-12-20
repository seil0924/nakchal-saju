import 'server-only';
import type {Chart} from './engine';
import type {DecisionMonths} from './decision-months';
import {GAN} from './manse-core';
import {ILGAN} from './ilgan';
import {HIDDEN_STEMS} from './saju-interpretation';
import {ZHI_KO, type Star} from './siksin';
import {josa} from './josa';

// 한 분기 안에서 같은 오행이 두 달 연달아 천간에 오는 구간을 비교한다.
// 2027년은 임계·갑을·무기·경신 순. 일간과 같은 글자도 '같은 글자인지' 확인하되
// 분포 계산에 넣지 않는다. 지장간에서 찾은 글자도 겉에 뜬 글자로 간주하지 않는다.
const pairs = [[1,2],[3,4],[7,8],[9,10]] as const;
type Month=DecisionMonths[number];

function position(c:Chart,m:Month) {
  const g=GAN.findIndex(v=>v===m.hanja[0]);
  const onTop=[c.yGan,c.mGan,c.dGan,c.hGan].flatMap((stem,i)=>stem===g?[['연간(年干)','월간','일간','시간(時干)'][i]]:[]);
  const inside=[c.yZhi,c.mZhi,c.dZhi,c.hZhi].flatMap((z,i)=>
    z!==null&&HIDDEN_STEMS[z].includes(g)?[['연지','월지','일지','시지'][i]+' '+ZHI_KO[z]]:[]);
  const location=onTop.length?onTop.join('·')+'에 드러납니다':
    inside.length?inside.join('·')+' 안에 숨어 있습니다':'확인한 천간과 지장간에 없습니다';
  const name=ILGAN[g].slug;
  return {name,star:m.star,month:Number(m.from.slice(5,7)),location,
    kind:onTop.length?'visible':inside.length?'hidden':'missing'};
}

// 같은 오행의 두 작용을 한 가지 거래에 비추어 보여 준다.
// (열 중 더 잘 맞는 것을 고르는 길흉표가 아니다.)
type Scene={ask:string;compare:string;whenFirst:string;whenSecond:string};
const contrasts:Record<Star,Scene>={
  편재:{
    ask:'하루를 비울 수 있다면 어디에 쓰시겠어요?',
    compare:'처음 만나는 큰 고객에게 갈지, 작은 주문을 매달 넣는 단골을 만날지 떠올려 보세요.',
    whenFirst:'새 문의가 들어온 날 적은 예상 금액과 실제로 두 번째 주문까지 받은 금액을 나란히 적어 보세요. 단골을 한 번 더 찾아가는 하루의 값이 달라 보일 수 있습니다.',
    whenSecond:'지금 단골 중 가장 오래 남은 곳도 한때는 처음 보는 손님이었습니다. 그때 어떤 작은 주문으로 서로를 시험했는지 기억나시나요?',
  },
  정재:{
    ask:'꼬박꼬박 입금되는데도 마음이 급한 이유는 뭘까요?',
    compare:'달마다 들어오는 대금으로 고정비를 치르는 동안, 모처럼 들어온 대량 주문의 자재비가 먼저 나가는 경우입니다.',
    whenFirst:'새 주문의 첫 입금이 한 달 밀린 경우를 가정해 보세요. 정기 거래에서 번 돈을 얼마나 오래 새 일에 묶어 둬야 하는지 보입니다.',
    whenSecond:'한꺼번에 큰돈이 들어온 날, 그 안에 다음 납품을 위해 미리 받은 돈도 있나요? 자유롭게 쓸 수 있는 몫만 남겨 보면 마음이 급했던 까닭을 짚을 수 있습니다.',
  },
  편관:{
    ask:'다급한 부탁을 한 번 들어준 게 다음 계약의 기준이 된다면요?',
    compare:'사정이 급하다고 해서 하루 앞당긴 납기를 다음 견적에서도 그대로 기대할 수 있습니다.',
    whenFirst:'“지난번은 다른 현장에서 하루를 빌렸습니다. 이번에도 그날까지 끝내려면 무엇을 먼저 줄일까요?” 이렇게 묻고 나서 변경할 조건을 정해도 좋습니다.',
    whenSecond:'평소 계약대로라면 받기 힘든 부탁도 있지요. 예외를 허락할 사람과 추가 비용을 승인할 사람이 같은지 물으면 답할 여유가 생깁니다.',
  },
  정관:{
    ask:'약속을 잘 지킬수록 바뀐 약속을 누가 감당할까요?',
    compare:'처음에는 납품만 맡았다가 고객이 급해져서 설치까지 맡는 장면을 생각해 보세요.',
    whenFirst:'원래 견적의 마지막 줄과 현장에서 실제로 마지막에 한 일을 비교해 보세요. 달라진 부분이 다음 견적에서 별도 항목이 될 수 있습니다.',
    whenSecond:'급한 일을 무사히 끝낸 직후가 그때 수고한 사람을 기억하기 가장 쉬운 때입니다. 누가 어디까지 책임졌는지 남겨 두면 재계약 때 설명이 짧아집니다.',
  },
  식신:{
    ask:'“지난번처럼 해 주세요”에 어디까지 들어 있을까요?',
    compare:'손님이 좋아한 것이 늘 같은 품질인지, 지난번에 특별히 바꿔 드린 한 부분인지에 따라 다음 주문이 달라져요.',
    whenFirst:'늘 해 오던 순서에서 한 단계만 생략해도 손님이 알아챌 부분을 찾아보세요. 그 부분이 사장님이 가격을 지킬 근거가 됩니다.',
    whenSecond:'한 번 해 드린 맞춤 작업을 다음에도 같은 시간 안에 끝낼 수 있나요? 두 번째 작업까지 시간을 재면 기본 가격에 넣어도 될지 가늠할 수 있어요.',
  },
  상관:{
    ask:'손님이 먼저 바꿔 달라고 했나요, 내가 아쉬워 손봤나요?',
    compare:'완성한 뒤에도 자꾸 눈에 걸려 한 번 더 손본 경험을 떠올려 보세요. 더 나은 방법을 찾는 시간과, 익숙한 솜씨로 약속을 지키는 시간이 한 견적에 들어 있습니다.',
    whenFirst:'바꿔 드린 부분을 손님이 다음 주문에서 먼저 찾았는지 돌아보세요. 개선 제안이 실제로 값을 받는 일이 될 수 있는 단서입니다.',
    whenSecond:'익숙한 품목 중 가장 자주 따로 설명하는 불편 한 가지를 골라 보세요. 오래 팔아 온 손길이 있어야 발견할 수 있는 새 상품의 출발점입니다.',
  },
  비견:{
    ask:'혼자 하면 빠른데 함께하는 이유가 남을까요?',
    compare:'같은 일을 둘이 맡으면 작업은 짧아져도 서로의 결과를 맞추는 시간이 늘기도 합니다.',
    whenFirst:'다른 사람이 내 방식과 다르게 했어도 손님이 만족했던 일을 하나 찾아보세요. 그 일만큼은 마지막 확인을 한 번 줄일 여지가 있어요.',
    whenSecond:'함께하면서 내가 새로 맡게 된 보이지 않는 역할은 무엇인가요? 일정 조율도 각자 맡은 일에 포함하면 일당을 비교할 기준이 생깁니다.',
  },
  겁재:{
    ask:'함께 딴 고객이 다음번에 한 사람만 찾으면요?',
    compare:'처음 거래를 소개한 사람과 계속 현장에 나간 사람이 다를 때, 각자 기억하는 공도 다를 수 있습니다.',
    whenFirst:'소개한 첫 주문과 다시 들어온 주문을 나눠 보세요. 처음 문을 열어 준 수고를 인정하면서 다음 일의 책임도 정할 수 있습니다.',
    whenSecond:'내 이름으로 온 연락이라도 첫 만남까지 누가 시간을 썼는지 생각해 보세요. 다음 주문이 들어오기 전에 그 수고를 어떻게 남길지 먼저 물어볼 수 있습니다.',
  },
  편인:{
    ask:'다들 안 된다는 일을 해결한 다음에 무엇이 남았나요?',
    compare:'이상한 원인을 찾아낸 사람과 다음번에 같은 실수를 막을 사람은 다를 수 있습니다.',
    whenFirst:'처음 어디서 낌새를 느꼈는지 한 줄만 남겨 보세요. 다음 사람이 그 신호를 알아보는 순간, 대표님께 걸려 오던 급한 전화가 한 통 줄어듭니다.',
    whenSecond:'매뉴얼에는 없었지만 이상해서 한 번 더 확인한 대목이 있나요? 익힌 절차로 풀리지 않은 사례가 사장님만의 진단 기준이 될 수 있어요.',
  },
  정인:{
    ask:'알려 준 대로 했는데 왜 결과가 달랐을까요?',
    compare:'하나씩 차근차근 가르쳐도 예외가 생기면 일하던 손이 멎습니다. 익힌 절차와 그때그때 원인을 찾아내는 눈 사이에 남은 일이 있어요.',
    whenFirst:'어디까지 혼자 판단해도 좋고 어느 때 꼭 전화해야 하는지, 실제로 겪은 예외 한 건을 놓고 이야기해 보세요.',
    whenSecond:'내가 감으로 알아챈 징후를 다른 사람이 눈으로 확인할 방법이 있는지 살펴보세요. 사진 한 장이 긴 설명을 대신할 수 있습니다.',
  },
};

export function quarterContrast(c:Chart,q:1|2|3|4,months:DecisionMonths) {
  const [a,b]=pairs[q-1].map(i=>position(c,months[i]));
  const describe=(p:typeof a)=>p.month+'월의 '+p.name+'('+p.star+')'+josa(p.star,'은')+' '+p.location+'.';
  const proof=a.kind==='missing'&&b.kind==='missing'
    ? (c.hGan===null?'시주를 뺀 세 기둥':'네 기둥')+'의 천간과 지장간에서 '+a.name+josa(a.name,'과')+' '+b.name+' 두 글자는 보이지 않습니다. '+a.month+'월의 '+a.star+josa(a.star,'과')+' '+b.month+'월의 '+b.star+josa(b.star,'은')+' 새로 마주할 선택에 비춰 보세요.'
    : describe(a)+' '+describe(b);
  const scene=contrasts[a.star];
  const firstShown=a.kind==='visible'||(a.kind==='hidden'&&b.kind==='missing');
  const secondShown=b.kind==='visible'||(b.kind==='hidden'&&a.kind==='missing');
  const focus=firstShown!==secondShown?(firstShown?a:b):null;
  const follow=focus?focus.month+'월의 '+focus.star+josa(focus.star,'을')+' 출발점으로 삼아 보세요. '+(firstShown?scene.whenFirst:scene.whenSecond):
    a.kind==='missing'?scene.whenFirst:scene.whenSecond;
  return [proof,scene.ask+' '+scene.compare,follow];
}
