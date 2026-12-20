import 'server-only';
import type {Chart} from './engine';
import type {OwnerCycle} from './owner-cycle';
import type {OwnerStage} from './owner-stage';
import {stemStar} from './ilgan';
import {HIDDEN_STEMS} from './saju-interpretation';
import {yearGanji} from './manse-core';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {josa} from './josa';
import {isWealth,wealthYears} from './timing-preview';

type Annual = OwnerCycle['years'][number];
type Block = NonNullable<OwnerCycle['cycle']>['blocks'][number];

const span=(year:Annual)=>year.year+'년('+year.name+')';
const startOf=(b:Block)=>b.from.y+'년 '+b.from.m+'월';
const pair=(a:Star,b:Star)=>a+josa(a,'과')+' '+b;

const decades:Record<Star,{theme:string; memory:string; present:string; next:string}>={
  비견:{
    theme:'내 이름으로 서는 때',
    memory:'여럿이 함께한 일이었는데 다음에는 유독 나를 지목해서 찾아온 사람이 있었나요?',
    present:'남이 정한 몫을 채울 때보다 스스로 판단하고 결과에 이름을 걸 때 힘이 나는 흐름입니다.',
    next:'그동안 조직이나 동료의 이름 아래 해 온 일 중 어느 것을 내 이름으로 가져갈지 고르는 일이 중요해져요.',
  },
  겁재:{
    theme:'사람이 모이고 몫이 갈리는 때',
    memory:'누군가와 손잡아 혼자서는 닿지 못할 기회를 얻었나요? 일이 끝나고도 같이하고 싶었던 상대는 누구였나요?',
    present:'동료가 손님을 데려오기도 하고 같은 자리를 두고 겨루기도 해요. 서로 잘하는 일이 다를수록 손잡을 이유가 또렷해집니다.',
    next:'새 동료를 만난다면 첫 일은 함께 해 보고, 다음 주문을 받을 권리는 누구에게 있는지 미리 이야기해 두세요.',
  },
  식신:{
    theme:'솜씨가 단골을 부르는 때',
    memory:'한두 번 거들던 일이 어느새 나에게 늘 맡기는 일로 바뀐 적이 있나요?',
    present:'한결같은 솜씨를 알아주는 사람과 인연을 맺기 좋은 흐름입니다. 손에 익을수록 더 빨리, 더 고르게 해내는 일에서 강점이 보여요.',
    next:'여러 일에 손을 댔다면 한 가지를 골라 깊이를 더해 보세요. 오래 쓸수록 좋은 점이 드러나는 일과 잘 맞습니다.',
  },
  상관:{
    theme:'익숙한 방식을 바꾸는 때',
    memory:'늘 하던 방식에 의문을 냈을 때, 누구는 불편해했지만 누군가는 그 말 덕에 일이 풀렸다고 한 적이 있나요?',
    present:'불편한 점을 먼저 알아보고 고칠 방법까지 내놓는 데 힘이 실립니다. 오래 지켜 온 절차를 손댈 때 상대가 지키고 싶어 하는 부분도 살펴야 해요.',
    next:'내 방식으로 바꾸고 싶은 일이 있다면 지금 방식으로는 어떤 불편이 남는지부터 모아 두세요. 변화를 설득할 재료가 됩니다.',
  },
  편재:{
    theme:'새 판로를 만나는 때',
    memory:'예상 밖의 제안으로 일의 폭이 넓어진 적이 있나요? 그때 만난 사람 가운데 지금도 연락이 이어지는 분을 떠올려 보세요.',
    present:'새 거래처와 다른 업종에 눈이 가기 쉽습니다. 낯선 사람을 잇는 힘을 쓰되, 일이 손을 떠난 뒤에도 남는 인연을 보세요.',
    next:'처음 가 보는 시장에서 누가 주문을 결정하는지 눈여겨보세요. 그 사람을 만나기까지 드는 시간도 거래를 여는 비용입니다.',
  },
  정재:{
    theme:'벌어 온 돈을 내 몫으로 남기는 때',
    memory:'정해진 날에 들어오는 수입 덕에 오래 준비한 일을 시작할 수 있었나요?',
    present:'기대할 만한 수입이 매달 얼마인지 아는 데서 마음이 놓이는 흐름입니다. 거래가 오래갈수록 약속한 금액과 실제로 들인 품을 대조해 보세요.',
    next:'한 번 크게 끝낸 일에서 손님이 다음에도 찾을 대목을 떼어 내 보세요. 일정한 간격으로 돌아오는 주문에 무게가 실립니다.',
  },
  편관:{
    theme:'중요한 책임을 맡아 시험받는 때',
    memory:'다른 사람이 망설인 일을 떠맡은 적이 있나요? 그 뒤로 결정권도 함께 커졌는지 돌아보세요.',
    present:'어려운 일을 맡아 이름을 알릴 기회와 부담을 함께 읽습니다. 문제를 푸는 힘이 남다를수록 급한 부탁도 한곳에 쏠리기 쉬워요.',
    next:'주변에서 기대하는 책임이 커질 때, 일정과 인원을 직접 조정할 수 있는 자리인지부터 살피세요.',
  },
  정관:{
    theme:'지킨 약속이 신용이 되는 때',
    memory:'말없이 지켜 온 원칙 하나가 정식 자리나 계약으로 이어진 적이 있나요?',
    present:'오랜 인연도 절차와 기준을 분명히 할 때 신용으로 쌓이기 쉽습니다. 가볍게 시작한 부탁에 내 이름과 책임이 어디까지 걸리는지도 중요해요.',
    next:'말로 인정받아 온 일을 자격이나 정식 계약으로 옮길 기회가 있다면 어떤 실적이 필요한지 먼저 알아두세요.',
  },
  편인:{
    theme:'남다른 안목이 값이 되는 때',
    memory:'남들이 지나친 문제를 혼자 파고든 적이 있나요? 그때 얻은 답을 나중에 누가 다시 물으러 왔나요?',
    present:'남다른 관점에서 답을 찾는 데 마음이 오래 머뭅니다. 혼자 쌓은 지식이 다른 사람의 선택을 바꾸는 순간을 눈여겨보세요.',
    next:'어려운 문제를 오래 붙든 경험이 귀해지는 흐름입니다. 해법을 찾기 전 어느 대목에서 남들과 다르게 봤는지 남겨 두세요.',
  },
  정인:{
    theme:'쌓아 온 실력이 신뢰를 얻는 때',
    memory:'믿고 배운 사람이 있었나요? 그분에게서 익힌 방식 중 지금까지 남은 것이 무엇인지 짚어 보세요.',
    present:'배운 것과 경력을 알아봐 주는 사람에게 인연이 닿기 쉬워요. 누군가 내 이름을 어떤 이유로 소개하는지에 귀 기울여 보세요.',
    next:'지금까지 혼자 쌓은 경험을 다른 사람이 믿고 따를 수 있는 기록으로 옮겨 보세요. 직접 나설 수 없는 자리에서도 그 기록이 대표님을 소개해 줍니다.',
  },
};

// 대운 지지의 본기는 하던 일을 이어 갈 때 바탕에 깔리는 조건으로 읽는다.
const base:Record<Star,string>={
  비견:'결정권이 내게 남는지가 중요합니다.',
  겁재:'함께하는 사람과 몫을 어떻게 나누는지가 오래 갈 관계를 좌우해요.',
  식신:'한 번 보여 준 솜씨를 다음에도 그대로 낼 수 있는지 살펴보세요.',
  상관:'내가 먼저 바꾸고 싶었던 일에 상대도 같은 불편을 느꼈는지 물어보세요.',
  편재:'평소 거래하던 업종 밖에서 내 솜씨가 쓰이는 자리도 눈여겨보세요.',
  정재:'돌아올 날짜를 아는 수입이 얼마나 있는지 짚어 보세요.',
  편관:'새로 맡을 책임을 감당할 여력이 있는지 살펴보세요.',
  정관:'일을 맡아도 된다는 신뢰를 어떤 약속으로 남길지가 중요해요.',
  편인:'남들이 쉽게 답하지 못하는 질문에 내 경험을 써 볼 만해요.',
  정인:'오랜 경력이나 배운 것을 확인해 줄 사람이 힘이 될 수 있어요.',
};

function branchOf(c:Chart,z:number) {
  const hidden=HIDDEN_STEMS[z];
  return stemStar(c.dGan,hidden[hidden.length-1]);
}

function decadeOf(c:Chart,b:Block) {
  const z=ZHI_KO.findIndex(z=>z===b.ganjiKo[1]);
  return {...b,branch:branchOf(c,z),start:startOf(b)};
}

function readDecades(c:Chart,cycle:OwnerCycle['cycle']) {
  const past:string[]=[];
  const index=cycle?.index??-1;
  const now=cycle && index>=0?decadeOf(c,cycle.blocks[index]):undefined;
  const next=cycle && !cycle.finished?cycle.blocks[index+1]:undefined;
  if(!cycle) {
    past.push('성별을 선택하지 않아 10년씩 이어지는 대운의 방향과 시작 시기는 정하지 않았어요. 태어난 날의 기운에 해마다 어떤 기운이 더해지는지 살펴볼게요.');
  } else if(cycle.finished) {
    past.push('계산한 여덟 대운이 모두 지난 시점이라 지금의 흐름은 해마다 들어오는 세운으로 읽습니다.');
  } else {
    if(cycle.estimated)past.push('태어난 시각을 몰라 정오를 기준으로 대운을 추정했어요. 시작 시점은 달라질 수 있고 절기가 바뀌는 날 태어났다면 대운의 순서도 달라질 수 있습니다.');
    if(index>0) {
      const prev=cycle.blocks[index-1],d=decades[prev.star];
      const first=cycle.blocks[0];
      const age=cycle.span==='0개월'?'태어난 직후인':'태어난 지 '+cycle.span+'이 지난';
      if(index>1)past.push(`${age} ${startOf(first)} 무렵 ${first.ganjiKo} 대운이 처음 시작됐고, 이후 10년마다 대운이 바뀌었어요.`);
      past.push(`${startOf(prev)} 무렵 시작한 ${prev.ganjiKo} 대운은 ‘${d.theme}’로 읽습니다. 그때의 ${prev.star} 기운을 지난 일과 견주어 보세요. ${d.memory}`);
    }
    if(now) {
      const d=decades[now.star];
      past.push(`${now.start} 무렵부터 10년은 ${now.ganjiKo} 대운입니다. 첫 글자 ‘${now.ganjiKo[0]}’${josa(now.ganjiKo[0],'은')} 대표님에게 ${now.star}입니다. ${d.present}`);
      past.push(now.star===now.branch
        ? `아래 글자 ‘${now.ganjiKo[1]}’에서도 ${now.star}${josa(now.star,'이')} 거듭 보여요. ${base[now.branch]}`
        : `그 바탕에는 ‘${now.ganjiKo[1]}’에서 읽는 ${now.branch} 기운이 있습니다. ${base[now.branch]}`);
    }
    if(next) {
      const d=decades[next.star];
      const opening=now?`${startOf(next)} 무렵이면 ${next.ganjiKo} 대운으로 넘어갑니다.`:`첫 10년 대운은 ${startOf(next)} 무렵 시작하는 ${next.ganjiKo} 대운입니다.`;
      past.push(`${opening} ${next.star}의 주제는 ‘${d.theme}’입니다. ${d.next}`);
    }
  }
  return {now,next,past,headline:now?now.ganjiKo+' 대운, '+decades[now.star].theme:'내게 돈이 움직이는 해'};
}

// 다른 한 글자가 같은 해도 새 거래(편재)와 계속되는 수입(정재)의 판단 기준을 구별한다.
type OtherStar = Exclude<Star,'편재'|'정재'>;
const receipts:Record<OtherStar,Record<'편재'|'정재',string>>={
  비견:{
    편재:'소개받은 첫 일에서 손님이 대표님을 직접 찾는 이유를 들어 보세요. 그 이유에 값을 매길 수 있어야 소개한 곳과도 각자 받을 몫을 정하기 쉬워요.',
    정재:'오래된 고객 중 대표님이 꼭 나서야 하는 곳을 골라 보세요. 그 거래에 묶이는 시간을 빼고도 다른 일을 받을 여유가 남는지가 재계약의 기준입니다.',
  },
  겁재:{
    편재:'다른 회사와 함께 큰 주문을 받는다면 누가 첫 비용을 내는지 보세요. 대금은 반씩 나눠도 한쪽만 자재비를 먼저 내면 기다리는 동안의 부담이 다릅니다.',
    정재:'동료와 정기 수입을 나눌 때는 첫 거래를 맺어 준 수고와 매번 거래를 유지하는 수고를 갈라 보세요. 두 번째 주문부터 같은 비율을 쓰는 게 맞을지 보입니다.',
  },
  식신:{
    편재:'익숙한 솜씨를 처음 만난 손님에게 팔 때는 견본 한 번에 든 시간도 세어 보세요. 매번 견본부터 다시 만들어야 한다면 첫 주문에 드는 품이 생각보다 큽니다.',
    정재:'같은 물건을 다시 만들어 주는 데 얼마나 빨라졌는지 살펴보세요. 두 번째부터 줄어드는 준비 시간이 정기 주문을 받을 때 남길 수 있는 몫이에요.',
  },
  상관:{
    편재:'새 거래처에서 기존 방식을 바꿔 달라고 한다면 어느 비용이 얼마나 줄어드는지 함께 확인하세요. 절약한 금액이 분명하면 개선안 자체에 값을 매길 수 있어요.',
    정재:'단골에게 새 방식을 권할 때는 지금 받는 돈에 어디까지 포함되는지 먼저 맞춰 보세요. 한 번 해 본 개선 작업이 다음부터 기본 서비스가 되기도 합니다.',
  },
  편관:{
    편재:'급히 맡아 달라는 큰 주문에서 당겨 쓰는 인건비와 늦춰야 할 다른 일의 몫을 더해 보세요. 새 주문으로 버는 돈이 그 둘을 넘는지가 관건입니다.',
    정재:'매달 일정한 돈을 받는 대신 급한 요청에 언제든 응해야 한다면, 가장 바쁜 한 달을 기준으로 다시 따져 보세요. 대기하는 시간에도 다른 일은 미뤄집니다.',
  },
  정관:{
    편재:'처음 들어가는 거래처의 실제 지급 절차를 알아보세요. 납품한 날부터 계산하는지, 검수를 마친 달의 말일부터 계산하는지에 따라 준비할 돈이 달라집니다.',
    정재:'정기 계약의 갱신일과 가격을 다시 정할 수 있는 날을 찾아보세요. 원가가 오르더라도 한동안 같은 값을 받아야 한다면 그 기간을 짚어 두세요.',
  },
  편인:{
    편재:'낯선 분야에서 해법을 묻는다면 진단만 맡길 때와 실행까지 맡길 때를 나눠 제안해 보세요. 손님이 어느 판단에 기꺼이 돈을 쓰는지 알 수 있어요.',
    정재:'특정한 문제가 생길 때만 부르는 곳이라면 문제가 되풀이되는 간격을 살펴보세요. 미리 짚어 줄 수 있는 징후가 있다면 정기 점검을 제안할 근거가 됩니다.',
  },
  정인:{
    편재:'믿을 만한 분이 소개한 새 거래라도 소개자와 실제 결제 담당자가 다를 수 있어요. 누가 어느 자료를 보고 돈을 내기로 결정하는지 짚어 두세요.',
    정재:'오래 쌓은 기록이 다시 돈이 될 단서예요. 지난번에 손본 내용과 다음에 확인할 날짜를 같이 건네면 손님도 다시 맡길 이유를 기억하기 쉽습니다.',
  },
};

// 같은 두 십성이 순서만 바꿔 다시 만나는 해에는 앞 장면의 결과를 살핀다.
const followUp:Record<Star,string>={
  비견:'앞서 함께 맡았던 일에서 손님이 지금도 대표님을 찾는 대목이 있나요? 따로 맡을 때도 처음 약속했던 품질을 지킬 수 있는지 보세요.',
  겁재:'이전에 함께 번 돈을 어떻게 나눴는지 떠올려 보세요. 그 뒤로도 한쪽에만 남아 있던 일이 있다면 이번에는 그 수고부터 계산해 두세요.',
  식신:'그때 한 번 팔았던 것을 다시 맡는다면 어디서 품이 덜 들까요? 첫 주문과 똑같이 준비해야 한다면 다음 물량을 할인하기는 이릅니다.',
  상관:'예전에 손님이 받아들인 제안과 끝내 망설인 제안을 맞춰 보세요. 값은 같아도 기다리는 시간이 달랐다면 이번에는 납품 순서를 바꿔 보세요.',
  정인:'앞선 거래가 끝난 뒤 손님이 남겨 준 말에 귀를 기울여 보세요. 그분이 소개해 준 강점과 내가 생각한 강점이 다르다면 새 제안의 첫 문장부터 달라져요.',
  편인:'그 무렵 유독 오래 걸린 일을 다시 해 본다면 어디부터 확인할까요? 돌아가는 길을 줄여 준 경험을 이번에는 상담에 담아 볼 만합니다.',
  정관:'그때 서로 다르게 기억한 약속이 있었다면 이번에는 어느 날 누가 무엇을 확인하는지 날짜와 이름을 함께 남겨 두세요.',
  편관:'지난번 수습에 가장 큰 비용이 든 문제가 다시 생기면 누가 책임질까요? 권한과 비용을 함께 나눌 상대가 있는지 살펴보세요.',
  편재:'그때 처음 거래한 고객이 다른 곳을 소개해 주었다면 어떤 말로 소개했는지 물어보세요. 새 판로에서 먼저 보여 줄 강점이 거기 있습니다.',
  정재:'그때 시작한 일 가운데 다시 주문이 온 것만 골라 보세요. 주문 사이에 따로 손본 일까지 세어야 오래 맡을 값을 정할 수 있습니다.',
};

function readReceipt(y:Annual,reverse?:Annual) {
  const {star,branchStar}=y;
  if(isWealth(star)&&isWealth(branchStar)) {
    if(star===branchStar)return `${span(y)}에는 두 글자 모두 ${star}입니다. `+(star==='편재'
      ? '새 판로가 여럿이라면 각각 첫 입금 전에 가장 많은 돈이 묶이는 날을 표시해 보세요. 겹치는 날에 두 건을 함께 맡을 만한지 알 수 있어요.'
      : '정해진 수입이 두드러지는 만큼 갱신을 앞둔 거래의 무게를 보세요. 가장 큰 한 곳이 쉬는 달에도 나머지 수입으로 매달 나가는 비용을 채울 수 있나요?');
    return `${span(y)}에는 ${pair(star,branchStar)}가 함께 보여요. `+(star==='편재'
      ? '새 거래를 여는 힘과 단골을 지키는 힘이 만납니다. 처음 주문한 손님에게 두 번째로 필요해질 일이 무엇인지, 언제쯤 다시 돈을 쓸지 물어보세요.'
      : '익숙한 수입에서 새 판로로 시선이 넓어져요. 단골 한 곳에서 새로 주문한 일이 다른 곳에서도 통할지 살펴보세요. 그 손님만의 특별한 조건을 덜어 내도 팔릴 만한가요?');
  }
  if(reverse)return `${span(y)}에는 ${reverse.year}년과 두 기운의 자리가 바뀌어요. 이번에는 ${star}${josa(star,'이')} 앞에 서고 ${branchStar}${josa(branchStar,'이')} 뒤를 받칩니다. ${followUp[star]}`;
  if(isWealth(star)&&!isWealth(branchStar)) {
    const source=star==='편재'?'새 판로':'꾸준한 수입';
    return `${span(y)}에는 ${source}${josa(source,'을')} 뜻하는 ${star}에 ${branchStar} 기운이 더해집니다. ${receipts[branchStar][star]}`;
  }
  if(!isWealth(star)&&isWealth(branchStar)) {
    return `${span(y)}에는 ${star} 아래에 ${branchStar}가 자리해요. ${receipts[star][branchStar]}`;
  }
  return '';
}

const pastQuestions:Record<Star,string>={
  비견:'그 무렵 누가 시키지 않아도 내 판단으로 밀고 나간 일이 있었나요?',
  겁재:'그때는 여럿이 나눠 맡고 나서야 서로 기대한 몫이 다르다는 걸 깨달은 일이 있었나요?',
  식신:'당시에 손에 익힌 일 가운데 나중에 다른 사람이 다시 부탁한 일이 있었나요?',
  상관:'그 무렵 익숙한 방식을 바꿔 보자고 먼저 나섰던 일이 있었나요?',
  정인:'그때 누군가 내 경력이나 실력을 알아봐 준 덕에 새 일을 맡은 적이 있나요?',
  편인:'그 무렵 남들과 다르게 봤던 문제가 뒤늦게 관심을 끈 적이 있나요?',
  정관:'당시 정식으로 맡은 자리나 문서로 맺은 약속이 있었나요?',
  편관:'그때 기회를 얻는 대가로 예상보다 무거운 책임을 감당한 적이 있나요?',
  편재:'그 무렵 새 인연을 통해 뜻밖의 수입이 생긴 적이 있나요?',
  정재:'그때 꾸준히 들어오던 돈 덕에 오래 준비한 일을 시도해 보셨나요?',
};

// 10년 전 세운은 천간만 같다. 10년 주기의 대운과 별개이며 과거의 일을 단정하지 않는다.
function compareYear(c:Chart,point:Annual) {
  const before=point.year-10;
  const {g,z}=yearGanji(before);
  const then=branchOf(c,z);
  const change=point.star===point.branchStar
    ? `두 글자에서 모두 ${point.star}${josa(point.star,'이')} 보이니`
    : `같은 ${point.star}에 ${point.branchStar}${josa(point.branchStar,'이')} 더해지니`;
  return `${point.year}년과 그보다 10년 앞선 ${before}년(${GAN_KO[g]}${ZHI_KO[z]})은 첫 글자 ‘${point.name[0]}’${josa(point.name[0],'이')} 같아요. ${before}년에는 그 아래에 ${then}${josa(then,'이')} 있었습니다. ${pastQuestions[then]} ${point.year}년에는 ${change} ${decisions[point.branchStar].meaning}도 눈여겨보세요.`;
}

function readMoney(c:Chart,{years,cycle}:OwnerCycle,stage?:OwnerStage) {
  const {recent,point,work}=wealthYears(years);
  const dates=recent.map(y=>y.year+'년');
  const period='입춘을 기준으로 '+years[0].year+'년부터 '+years[years.length-1].year+'년까지 8년';
  const turning=point
    ? `${period}의 세운에서 재성이 보이는 해는 ${dates.join(', ')}입니다. 새 거래에서 오는 돈은 편재, 꾸준히 받는 돈은 정재로 읽어요.`
    : `${period} 동안은 해마다 두 글자의 중심 기운에 재성이 보이지 않아요. 이때도 솜씨를 어떤 일에 쓰느냐에 따라 수입을 만드는 길은 열려 있습니다.`;
  const windows=recent.map((y,i)=>{
    const reverse=recent.slice(0,i).find(x=>x.star===y.branchStar && x.branchStar===y.star);
    const text=readReceipt(y,reverse);
    if(y!==point)return text;
    if(stage==='starting')return text+' 처음 시작한다면 손님이 다음에 돈을 내는 날까지 내 쪽에서 먼저 써야 할 돈도 적어 두세요.';
    if(stage==='running')return text+' 비슷한 조건의 지난 거래가 있다면 첫 입금 때와 두 번째 입금 때 손에 남은 금액을 견줘 보세요.';
    return text;
  });
  // 첫 대운이 시작된 뒤 20년 이상 지난 경우에만 과거와 대조한다.
  if(point && cycle && cycle.index>=2)windows.splice(recent.indexOf(point)+1,0,compareYear(c,point));
  if(work) {
    windows.push(`${span(work)}의 ${work.star}${josa(work.star,'은')} `+(work.star==='식신'
      ? '솜씨를 거듭 써서 값을 만드는 힘입니다. 한 번 끝낸 일의 어느 부분을 다음 손님에게도 그대로 제공할 수 있을지 살펴보세요.'
      : '익숙한 일을 새롭게 제안하는 힘입니다. 손님이 늘 불편해한 순서 하나를 덜어 내면 그만큼 값을 더 낼 의향이 있는지 먼저 확인해 보세요.'));
  }
  return {point,when:dates.join('·'),turning,windows};
}

// 해의 천간은 당면한 선택, 지지의 본기는 그 선택에 붙는 조건으로 읽는다.
// 달라지는 두 십성을 한 장면에 놓아 같은 계열의 해가 연달아 와도 결론을 구별한다.
type Decision = {
  title:string; meaning:string; condition:string;
  running:string; starting:string; people:string;
};
const decisions:Record<Star,Decision>={
  편인:{
    title:'남들이 놓친 원인에 값을 매길 때',
    meaning:'문제를 남다르게 짚어 내는 눈',
    condition:'남들이 보기 전에 대표님만 먼저 알아챈 단서가 있었나요?',
    running:'손님이 상담만 받고 돌아간 일을 떠올려 보세요. 그 조언 덕분에 불필요한 공사나 구매를 피했다면, 원인을 찾아 주는 일에도 따로 값을 매길 근거가 생긴 셈이에요.',
    starting:'첫 손님이 결정을 미룬 이유부터 들어 보세요. 두 가지 선택 중 무엇이 맞는지 몰라서라면, 둘을 비교하고 이유를 짚어 주는 짧은 상담부터 제안해 볼 수 있어요.',
    people:'판단하는 데 하루가 걸리는지, 자료를 모으는 데 하루가 걸리는지 나눠 보세요. 준비에 시간이 다 간다면 자료를 추릴 일부터 맡길 수 있습니다.',
  },
  정인:{
    title:'소개가 실제 계약으로 이어지는 조건',
    meaning:'경험을 믿어 주는 사람의 힘',
    condition:'내 설명을 처음 듣는 사람도 믿을 만한 근거가 있나요?',
    running:'소개받은 손님이 계약 직전에 다시 묻는 말에 귀 기울여 보세요. “전에 하셨던 분이 이번에도 오시나요?”라면 누가 맡고 대표님이 어디까지 확인할지를 계약 전에 알려 주세요.',
    starting:'아는 분에게 첫 손님을 소개받는다면 그분이 나를 어떤 말로 소개했는지 들어 보세요. 기대하는 수준이 내 경험과 다르면 처음에 책임질 수 있는 한 가지부터 다시 제안하세요.',
    people:'첫 상담을 넘겨주고 싶다면 동료와 함께 지난 사례 하나를 골라 각자 손님에게 어떻게 설명할지 말해 보세요. 설명이 갈린 대목부터 기준을 맞추면 됩니다.',
  },
  비견:{
    title:'직접 해야 할 일과 맡겨도 될 일',
    meaning:'내 이름을 걸고 이끄는 힘',
    condition:'여럿이 맡아도 마지막 결정권은 누구에게 있나요?',
    running:'주문이 겹쳐 한 곳만 갈 수 있다면 어느 손님을 직접 만나시겠어요? 다른 사람이 가도 다시 찾는 곳이라면 다음 주문부터 그 사람을 담당자로 소개해 볼 만해요.',
    starting:'내 이름을 듣고 찾아온 손님에게 어느 대목을 꼭 내가 맡았으면 하는지 물어보세요. 답이 첫 상담에만 모인다면 제작까지 혼자 끌어안을 이유가 줄어듭니다.',
    people:'채용을 고민한다면 대표님이 빠진 자리에서 같은 품질로 끝낼 일부터 세어 보세요. 매번 다시 손봐야 한다면 아직 일을 넘기는 데 드는 품이 큽니다.',
  },
  겁재:{
    title:'일을 같이 따낸 뒤 남는 몫',
    meaning:'한 기회를 두고 서로 돕고 겨루는 힘',
    condition:'함께한 사람과 공을 어떻게 나누기로 했나요?',
    running:'다른 회사가 함께 입찰하자고 하면 누가 수주 뒤의 연락까지 맡는지 짚어 보세요. 계약금은 같이 받아도 끝까지 한쪽만 불려 다닌다면 나눌 몫이 달라져요.',
    starting:'친한 분이 동업을 제안했다면 첫 주문 한 건에 들어갈 품을 각자 적어 보세요. 둘 다 상대가 할 줄 알았던 일을 찾아내야 시작할 때 맡을 역할이 보입니다.',
    people:'도움이 필요한 때가 일감을 따올 때뿐이라면 건별로 손을 잡아 보세요. 납품 뒤에도 그 사람의 일이 꾸준히 이어질 때 상시로 함께할 이유가 생깁니다.',
  },
  식신:{
    title:'두 번째 주문이 보여 주는 확장의 여지',
    meaning:'같은 솜씨를 꾸준히 내는 힘',
    condition:'다음 주문 때도 같은 시간에 같은 품질을 낼 수 있나요?',
    running:'같은 주문 세 건을 펼치고 준비부터 마무리까지 늘 같았던 부분을 찾아보세요. 그 부분만 묶어 기본 가격을 정하면 손님마다 달라지는 부탁은 따로 계산하기 쉬워요.',
    starting:'첫 주문을 마친 날에 바로 다음 주문을 받는다고 생각해 보세요. 다시 사야 할 재료와 한 번 준비하면 계속 쓰는 도구를 나눠야 두 번째부터 남는 돈이 보입니다.',
    people:'주문이 늘 때마다 같은 공정 앞에 일이 밀린다면 그 자리가 사람을 보탤 후보예요. 자재를 기다리느라 멈춘 시간은 빼고 보세요.',
  },
  상관:{
    title:'새 제안에 담을 약속의 범위',
    meaning:'익숙한 절차를 바꾸는 힘',
    condition:'원래 방식에서 상대가 꼭 지키고 싶은 것은 무엇인가요?',
    running:'오래된 거래처에 새 방식을 권할 때는 한 건만 바꿔 보기로 하세요. 손님이 편해져도 내 쪽에 확인 절차가 늘었다면 다음 견적에는 그 품도 담아야 합니다.',
    starting:'기존 상품에서 손님이 가장 번거로워하는 순서를 하나만 바꿔 보세요. 바뀐 모습에 관심을 보인 분이 실제로 첫 주문까지 할 때 제안의 값을 가늠할 수 있어요.',
    people:'새 방식을 가르치는 시간이 한 번으로 끝나는지, 주문마다 새로 설명해야 하는지 보세요. 매번 달라진다면 채용 전에 한 가지 방식부터 익숙하게 만드는 편이 수월해요.',
  },
  편재:{
    title:'새 판로를 열기 전에 따져 볼 여력',
    meaning:'새 거래에서 기회를 알아보는 힘',
    condition:'새로 만난 상대가 실제로 주문을 결정하는 사람인가요?',
    running:'큰 주문을 맡으면 어느 단골의 일을 미뤄야 하는지 먼저 짚어 보세요. 기다려 주기 어려운 곳이 있다면 새 주문을 나눠 납품할 수 있을 때와 한꺼번에 맡을 때를 따로 견적 내세요.',
    starting:'큰 첫 주문을 제안받았다면 처음부터 전량을 마련할 때와 소량을 먼저 낼 때 필요한 돈을 따져 보세요. 처음 받기로 한 돈으로 첫 물량을 마련할 수 있는지도 보세요.',
    people:'일감이 몰리는 기간과 새 직원이 일을 익히는 기간을 겹쳐 보세요. 일이 먼저 끝난다면 이번 물량만 도울 사람을 찾는 쪽도 검토할 만해요.',
  },
  정재:{
    title:'정기 수입으로 감당할 수 있는 고정비',
    meaning:'약속한 대가를 꾸준히 받는 힘',
    condition:'들어올 돈의 액수와 날짜를 함께 알고 있나요?',
    running:'재계약을 앞두고 있다면 작년과 올해 같은 주문에 든 비용을 견줘 보세요. 금액을 올리기 어렵다면 매달 방문하는 횟수나 제공하는 수량을 먼저 조정해 볼 수 있어요.',
    starting:'첫 주문이 한 달 뒤에 또 온다고 가정해 보세요. 그 사이 문을 열어 두는 데 드는 돈과 한 번 팔아 남는 돈을 견주면 한 달에 필요한 주문 수가 보입니다.',
    people:'매달 나갈 급여를 따질 때는 가장 조용한 달에 남길 수 있는 돈을 기준으로 삼아 보세요. 계약이 끝나면 함께 사라지는 수입은 따로 표시하세요.',
  },
  편관:{
    title:'급한 일에 내 이름을 걸기 전에',
    meaning:'어려운 책임을 맡아 역량을 보이는 힘',
    condition:'차질이 생겼을 때 일정까지 직접 조정할 수 있나요?',
    running:'거래처가 납기를 당겨 달라고 하면 상대가 먼저 보내야 할 자료부터 짚으세요. 자료를 늦게 받았을 때 달라지는 완료일도 합의해야 급한 일이 온전히 내 부담이 되지 않아요.',
    starting:'경력을 쌓을 기회라며 버거운 일을 제안받았다면, 문제가 생겨도 직접 수습할 수 있는 범위까지만 나눠 맡을 수 있을지 물어보세요.',
    people:'다들 바쁜데 마지막 승인을 기다리느라 늦는다면, 사람을 늘려도 그 앞에 줄이 생깁니다. 대신 판단해 줄 사람이 필요한 대목부터 찾아보세요.',
  },
  정관:{
    title:'말로 쌓은 신용을 계약에 담는 법',
    meaning:'약속과 절차로 신뢰를 쌓는 힘',
    condition:'양쪽이 일이 끝났다고 판단할 기준이 같나요?',
    running:'정식 거래로 옮기기 전에 시험 삼아 해 줬던 일부터 짚어 보세요. 앞으로도 같은 가격에 계속할 일만 골라 계약서에 옮겨야 첫 호의가 계속되는 의무로 남지 않습니다.',
    starting:'첫 계약을 앞두고 손님에게 “무엇을 받으시면 바로 확인해 주실 수 있을까요?”라고 물어보세요. 그 답을 납품 목록과 맞춰야 잔금을 언제 청구할지도 분명해집니다.',
    people:'한 사람의 자격이 있어야 맡을 수 있는 일이라면 그 자격이 필요한 기간도 확인하세요. 계약 기간 내내 필요한 역할인지 한 번 검토할 일인지에 따라 채용 판단이 달라집니다.',
  },
};

function natalLink(c:Chart,y:Annual) {
  const z=ZHI_KO.findIndex(v=>v===y.name[1]);
  const day=ZHI_KO[c.dZhi],year=y.name[1];
  if(z===c.dZhi) {
    const echo=y.star==='비견'?'태어난 날과 이 해의 두 글자가 모두 '+y.name+'입니다.':'태어난 날과 이 해의 아래 글자가 모두 ‘'+day+'’입니다.';
    return echo+' 예전에도 비슷한 갈림길에 섰다면 그때 어떤 결정을 내렸고, 그 뒤에도 남은 일은 무엇이었는지 돌아보세요.';
  }
  if(Math.abs(z-c.dZhi)===6)return `태어난 날의 ‘${day}’${josa(day,'과')} 이 해의 ‘${year}’${josa(year,'은')} 서로 마주 보는 충입니다. 가까운 사람과 하던 일이 달라질 여지를 읽으니, 예전 약속 중 지금도 각자 지킬 수 있는 것을 확인해 보세요.`;
  if((z+c.dZhi)%12===1)return `태어난 날의 ‘${day}’${josa(day,'과')} 이 해의 ‘${year}’${josa(year,'은')} 한 쌍을 이루는 육합입니다. 함께하고 싶은 사람이 있다면 둘이 따로 할 때보다 수월해지는 일이 무엇인지 찾아보세요.`;
  return '';
}

function turningMonth(next:Block|undefined,y:Annual,estimated?:boolean) {
  if(!next)return '';
  // 해의 간지는 입춘 기준이다. 양력 1월의 교운은 전년도 세운에 속한다.
  // 대운 계산은 달까지만 제공되므로 2월에는 입춘 전후 어느 쪽인지 단정하지 않는다.
  const {y:year,m}=next.from;
  if(y.year!==(m===1?year-1:year))return '';
  const start='양력 '+startOf(next)+' 무렵';
  const change=next.ganjiKo+' 대운으로 넘어가는 '+(estimated?'예상 시점입니다.':'시점입니다.');
  if(m===2)return start+'은 입춘과 가까워요. 이즈음이 '+change;
  return start+'이 '+change;
}

function yearOpening(c:Chart,y:Annual,previous?:Annual,closing=false) {
  const {star,branchStar,name}=y;
  const {meaning}=decisions[star];
  const branch=decisions[branchStar];
  if(star===branchStar) {
    if(previous && previous.star===previous.branchStar)return `${previous.name}년에는 ${previous.star}${josa(previous.star,'이')}, 이번 ${name}년에는 ${star}${josa(star,'이')} 위아래로 겹칩니다. 이번에 눈여겨볼 건 ${meaning}입니다. “${branch.condition}”`;
    return `${name}년의 ‘${name[0]}’${josa(name[0],'과')} ‘${name[1]}’ 모두 대표님에게 ${star}입니다. ${meaning}${josa(meaning,'을')} 뜻하는 글자가 두 번 겹치니 이 질문부터 짚어 보세요. “${branch.condition}”`;
  }
  if(closing)return `세 번째 해인 ${name}년에는 ‘${name[0]}’에서 ${star}${josa(star,'을')}, ‘${name[1]}’에서 ${branchStar}${josa(branchStar,'을')} 읽어요. ${meaning}${josa(meaning,'과')} ${branch.meaning}${josa(branch.meaning,'을')} 함께 살필 차례입니다. “${branch.condition}”`;
  const reading=!previous
    ? `대표님의 일간 ‘${GAN_KO[c.dGan]}’${josa(GAN_KO[c.dGan],'을')} 기준으로 보면 ${name}년의 ‘${name[0]}’${josa(name[0],'은')} ${star}, ‘${name[1]}’${josa(name[1],'은')} ${branchStar}입니다. ${meaning}에 ${branch.meaning}${josa(branch.meaning,'이')} 더해지는 모습이에요.`
    : `${previous.name}년의 ${previous.star}에서 ${name}년의 ${star}${josa(star,'으로')} 바뀌면서 ${meaning}${josa(meaning,'이')} 중요해져요. 여기에 ‘${name[1]}’에서 읽는 ${branchStar}, 곧 ${branch.meaning}도 함께 살펴보세요.`;
  return reading+' “'+branch.condition+'”';
}

function readYears(c:Chart,years:Annual[],next:Block|undefined,stage?:OwnerStage,estimated?:boolean) {
  return years.slice(0,3).map((y,i)=>{
    const plan=decisions[y.star];
    return {title:span(y)+' · '+plan.title,body:[
      yearOpening(c,y,years[i-1],i===2),
      plan[stage??'running'],
      plan.people,
      natalLink(c,y),turningMonth(next,y,estimated),
    ].filter(Boolean)};
  });
}

export function readTiming(c:Chart,rhythm:OwnerCycle,stage?:OwnerStage) {
  const {cycle,years}=rhythm;
  const periods=readDecades(c,cycle);
  const three=readYears(c,years,periods.next,stage,cycle?.estimated);
  return {...periods,...readMoney(c,rhythm,stage),first:years[0],three};
}
