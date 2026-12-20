// 무료 신년운세에서 원국과 절기월이 만나는 장면 하나만 공개한다.
// 유료 본문과 대운은 클라이언트로 가져오지 않는다.
import { ILGAN } from './ilgan';
import { josa } from './josa';
import { SIP, ZHI } from './manse-core';
import type { months2027 } from './new-year-2027';
import { featuredMonth2027 } from './newyear-trios';
import type { PChart } from './preview';
import { ZHI_KO, type Star } from './siksin';

const elements = ['목', '화', '토', '금', '수'];
const branch = (z:number) => ZHI_KO[z] + '(' + ZHI[z] + ')';
type Hint = { topic:string; question:string; scene:string; offer:string };

// 삼합·방합에서 모이는 오행을 일간과 대조한다. 합화나 재물의 증감으로 단정하지 않는다.
const groups: Record<typeof SIP[number],Hint> = {
  비겁: {
    question:'이익은 반씩, 손님이 다시 부르면 누가 갈까요?',
    topic:'함께 일하는 사람과 내 몫을 보는 비겁',
    scene:'두 사람이 반씩 나누기로 한 일에서 손님이 한 번 더 와 달랍니다. 처음부터 그 몫까지 반씩 맡기로 했나요?',
    offer:'함께 키울 일과 내가 직접 맡을 일을 어떻게 나눌까요?',
  },
  식상: {
    question:'“금방 하는 일”에 얼마를 받아야 할까요?',
    topic:'솜씨를 밖으로 드러내는 식상',
    scene:'손님이 “이건 금방 하시잖아요”라고 할 때가 있어요. 그 십 분을 줄이려고 몇 번을 고쳤는지 보여 줄 작업 하나를 골라 보세요.',
    offer:'내 실력을 보여 줄 때와 그 대가를 정할 때는 어떻게 다를까요?',
  },
  재성: {
    question:'주문이 커질수록 왜 내 돈이 더 들까요?',
    topic:'돈의 흐름을 읽는 재성',
    scene:'큰 주문이 오더라도 계약금 200만 원을 받고 재료비 400만 원을 먼저 내면, 다음 입금까지 200만 원은 대표님이 댑니다. 그사이에 어떤 돈이 더 나갈까요?',
    offer:'새 주문을 받을 때와 밀린 대금을 챙길 때는 어떻게 다를까요?',
  },
  관성: {
    question:'일은 끝났는데 잔금은 누가 승인할까요?',
    topic:'지켜야 할 약속과 책임을 보는 관성',
    scene:'“다 됐네요” 하고 돌아간 분과 잔금 서류에 도장을 찍을 분이 다를 수 있어요. 어느 쪽의 확인이 있어야 일이 끝나는지 짚어 보세요.',
    offer:'제안부터 서명과 잔금까지, 언제 무엇을 확인할까요?',
  },
  인성: {
    question:'사장님이 하루만 자리를 비워도 일이 멈추나요?',
    topic:'배우고 전하는 힘을 뜻하는 인성',
    scene:'직원에게 일을 다 가르쳤는데도 전화가 옵니다. “사장님, 이 정도는 제가 할인해 드려도 돼요?” 일하는 순서만큼 혼자 정해도 되는 범위가 중요할 수 있어요.',
    offer:'직접 가르칠 일과 사람을 더 쓸 일은 어떻게 가릴까요?',
  },
};

// 새로 모이는 세 글자가 없으면 입춘 뒤 일지와 처음 육합 또는 충을 이루는 달을 읽는다.
// 일지와 육합하는 달은 일간과 음양이 다르고, 마주 보는 달은 일간과 음양이 같다.
const encounters: Record<Star,Hint> = {
  비견: {
    question:'두 손님이 같은 날 나만 찾는다면요?',
    topic:'내가 결정하는 힘',
    scene:'“다음에도 꼭 사장님이 와 주세요”라는 말을 들으면 뿌듯하죠. 같은 날 두 곳에서 사장님을 찾으면 누구에게 어떤 일을 맡길 수 있을까요?',
    offer:'내 이름으로 지킬 약속과 나눠 맡을 일을 어떻게 가릴까요?',
  },
  겁재: {
    question:'밤늦은 전화도 반씩 받으시나요?',
    topic:'여럿이 나누는 몫',
    scene:'동료와 매출은 반씩 나눠도 늦은 밤 손님 전화는 한 사람이 받을 수 있어요. 약속을 다시 잡을 때는 그 시간도 함께 세어 보세요.',
    offer:'동료와 나눌 몫과 내게 남는 돈은 어떻게 달라질까요?',
  },
  식신: {
    question:'단골의 주문이 두 배가 되면요?',
    topic:'꾸준히 해 온 솜씨',
    scene:'물량이 늘어도 값은 그대로 해 달라는 부탁을 받으셨나요? 그동안 직접 챙긴 맛이나 마감을 지키려면 누구의 손이 한 번 더 필요할까요?',
    offer:'단골을 지키면서 새 주문을 받을 여유는 어디서 생길까요?',
  },
  상관: {
    question:'더 좋은 방법을 왜 손님은 싫어할까요?',
    topic:'더 나은 방식을 찾는 힘',
    scene:'더 빠른 방법을 찾아냈는데 손님은 예전처럼 해 달랍니다. 바꿔도 괜찮은 부분을 하나만 고른다면 어디일까요?',
    offer:'새 제안을 꺼낼 때와 익숙한 방식을 지킬 때는 어떻게 다를까요?',
  },
  편재: {
    question:'첫 거래를 위해 단골의 약속을 미뤄도 될까요?',
    topic:'새 거래를 알아보는 눈',
    scene:'“이번에 잘해 주시면 계속 맡길게요.” 낯선 손님의 그 말에 마음이 흔들린다면 먼저 한 약속은 그대로 두고, 첫 주문을 두 번에 나눠 드려도 될지 물어보세요.',
    offer:'새 판로를 찾는 달과 고정 매출을 살필 달은 어떻게 다를까요?',
  },
  정재: {
    question:'입금이 단 사흘 늦어져도 마음이 무거운 이유',
    topic:'약속한 때에 받는 대가',
    scene:'원래 금요일이던 입금이 다음 월요일로 밀리면 단 사흘 차이예요. 그사이에 월급날이 끼어 있다면 어떤 약속부터 다시 잡아야 할까요?',
    offer:'계약을 맺고 대금을 받기까지 내게 중요한 달은 언제일까요?',
  },
  편관: {
    question:'급한 일은 왜 내 주말부터 가져갈까요?',
    topic:'갑자기 커지는 책임',
    scene:'“이번 한 번만 급하게 해 주세요.” 그 말을 듣고 비워 둔 주말부터 지운 적이 있다면, 이번에는 바꿀 수 있는 납기부터 물어보세요.',
    offer:'감당할 수 있는 주문과 부담이 큰 약속을 어떻게 가릴까요?',
  },
  정관: {
    question:'아는 사이에 계약서를 쓰려니 어색하신가요?',
    topic:'서로 지킬 기준',
    scene:'오랫동안 말로 정해 온 일을 계약서에 옮길 때예요. 방문 횟수가 한 달에 두 번이라는 말에 긴급 출동까지 포함될까요?',
    offer:'새 계약과 재계약에서 따로 살펴야 할 조건은 무엇일까요?',
  },
  편인: {
    question:'견적을 보낸 뒤에도 한 가지가 마음에 걸리나요?',
    topic:'남들이 놓친 사정을 보는 눈',
    scene:'견적을 내면서도 걸리는 한 가지가 있어 다시 현장에 가 본 적 있으세요? 다음 견적에는 추가 점검이 필요한 조건을 미리 써 두세요.',
    offer:'꼼꼼히 살필 일과 과감히 맡길 일은 어떻게 구분할까요?',
  },
  정인: {
    question:'사람을 더 뽑았는데 왜 퇴근이 늦어질까요?',
    topic:'배우고 가르치는 힘',
    scene:'새로 온 사람에게 일을 알려 주느라 정작 내 일은 퇴근 뒤에 시작됩니다. 첫 주에 혼자 해 볼 수 있게 가르칠 일 하나를 골라 보세요.',
    offer:'사람을 키울 때와 일감을 늘릴 때는 어떻게 다를까요?',
  },
};

export function newYearPreview(c:PChart, months:ReturnType<typeof months2027>) {
  const natal = [
    { z:c.dZhi, label:'태어난 날' }, { z:c.hZhi, label:'태어난 시각' },
    { z:c.mZhi, label:'태어난 달' }, { z:c.yZhi, label:'태어난 해' },
  ];
  const { index,z,trio } = featuredMonth2027(c);
  const month=months[index-1];
  const base = { month:index, from:month.from, ganji:month.ganjiKo, star:month.star };
  const day = ILGAN[c.dGan].slug;
  if (trio) {
    const [first,second] = trio.branches.filter(b => b !== z);
    const source = (b:number) => natal.find(h => h.z === b)!.label + '의 ' + branch(b);
    const hint = groups[SIP[(trio.el-c.dayMasterEl+5)%5]];
    const element = elements[trio.el];
    return {
      ...base, ...hint, kind:trio.kind,
      basis:source(first)+josa(ZHI_KO[first],'과')+' '+source(second)+'에 이달의 '+branch(z)+josa(ZHI_KO[z],'이')+
        ' 더해지면 '+trio.name+' '+trio.kind+'의 세 글자가 모여요.',
      reading:'이때 눈여겨보는 '+element+' 기운은 '+day+'에게 '+hint.topic+'입니다.',
    };
  }
  const hint = encounters[month.star];
  const clash = Math.abs(z-c.dZhi)===6;
  return {
    ...base, ...hint, kind:clash?'충' as const:'육합' as const,
    basis:'태어난 날의 '+branch(c.dZhi)+josa(ZHI_KO[c.dZhi],'과')+' 이달의 '+branch(z)+josa(ZHI_KO[z],'이')+
      (clash?' 서로 마주 보는 충입니다. 평소의 생활과 새로 맡는 일이 엇갈리는 장면을 떠올려 보세요.':
        ' 짝을 이루는 육합입니다. 상대와 마음이 맞을수록 말없이도 통할 거라 여긴 조건을 돌아보세요.'),
    reading:day+'에게 이달의 '+month.star+josa(month.star,'은')+' '+hint.topic+'입니다.',
  };
}
