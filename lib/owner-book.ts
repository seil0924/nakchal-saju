import 'server-only';
import type {Chart} from './engine';
import {josa} from './josa';
import {ILGAN} from './ilgan';
import {GAN_KO,ZHI_KO} from './siksin';
import {interpretChart} from './saju-interpretation';
import {ownerStory} from './owner-story';
import {cardScene, contracts, firstOffers, moneyBasis, monthScenes, ownerGuide} from './owner-reading';
import {judgeSajang} from './sajang';
import type {OwnerCycle} from './owner-cycle';
import type {QuoteExample} from './quote-example';
import {compareQuote} from './quote-math';
import type {Focus} from './reading-focus';

const cases = {
  비겁: {
    headline:'사람을 모으는 능력에도 값이 있습니다',
    scene:'동료가 갑자기 빠진 날, 주변에 전화를 돌려 빈자리를 메웠다고 해볼게요. 손님은 약속한 시간에 일이 끝났다는 사실만 기억합니다. 그 시간을 지키기 위해 누가 아침부터 뛰었는지는 모를 수 있어요.',
    lesson:'대표님이 파는 것은 일손만이 아닙니다. 한 팀이 멈췄을 때 다른 팀이 이어받게 만드는 조율까지가 상품이에요.',
    choice:'다음 현장에서 두 팀의 일정이 어긋나면 누가 먼저 판단하고, 그 과정에 쓴 시간은 어떻게 정산할까요?',
    end:'다음 정산에서는 팀별 몫을 나누기 전에 대표님이 움직인 시간을 한 줄로 남겨 보세요.'
  },
  식상: {
    headline:'손님이 쉽게 부탁하는 일에 대표님의 값이 숨어 있어요',
    scene:'처음 온 손님이 샘플을 보더니 “여기만 조금 바꿔 주실 수 있죠?”라고 합니다. 고치는 데 얼마나 걸릴지보다 어떻게 고칠지가 먼저 떠오르나요? 그런 순간에 대표님의 솜씨가 가장 또렷하게 보입니다.',
    lesson:'손님이 다시 찾는 이유는 부탁을 다 들어줬기 때문일까요, 말로 설명하기 어려운 불편까지 알아보고 고쳐 줬기 때문일까요? 둘을 구분해야 다음에 무엇에 값을 붙일지 알 수 있어요.',
    choice:'제작을 맡은 사람이 손님과 직접 이야기하다가 “그 정도는 해 드릴게요”라고 약속하면, 추가 납기는 누가 책임질까요?',
    end:'다음에는 “바로 고쳐 드릴게요”라고 답하기 전에, 처음 약속한 부분과 새로 부탁받은 부분을 나눠서 보여 주세요.'
  },
  재성: {
    headline:'거래를 알아보는 눈과 돈이 돌아오는 시간',
    scene:'단골이 다음 달 물량을 두 배로 늘려 달라고 합니다. 마침 싸게 자재를 구할 곳까지 떠올라요. 그런데 매입처는 월요일에 돈을 달라고 하고, 단골은 다음 달 말에야 잔금을 줍니다.',
    lesson:'좋은 거래를 알아보는 감각은 분명 강점이에요. 그 기대가 커질수록 물건을 사는 날과 돈을 받는 날 사이를 누가 감당하는지 살펴야 합니다.',
    choice:'돈을 먼저 낸 사람과 판로를 연 사람이 다를 때, 반품이 생기면 누구의 몫에서 먼저 뺄까요?',
    end:'다음 주문을 받을 때는 얼마가 남는지 계산한 종이에, 내 돈이 가장 많이 묶이는 날짜도 함께 적어 보세요.'
  },
  관성: {
    headline:'약속을 지키는 힘이 대표님을 지치게 할 때',
    scene:'납품은 이미 끝났는데 담당자가 바뀌어 검수 서류를 한 번 더 만들어 달라고 합니다. “제가 끝까지 책임지겠습니다”라는 말로 오래 거래한 곳이라 거절하기 어렵습니다.',
    lesson:'약속을 지키는 신뢰에는 끝나는 기준도 필요해요. 그 기준이 있어야 다음 손님과의 약속도 지킬 수 있습니다.',
    choice:'현장 담당자가 하루 더 나가야 하는 일이 생기면, 재방문을 약속할 권한과 비용을 승인할 권한이 같은 사람에게 있나요?',
    end:'다음 거래에서는 납기일 옆에 검수가 끝나는 날도 적어 보세요. 그날 이후의 책임까지 서로 이해하면 다음 약속이 가벼워집니다.'
  },
  인성: {
    headline:'주문 전에 건네는 답이 이미 상품일 수 있어요',
    scene:'견적을 부탁한 사람이 자료를 한 묶음 보냈습니다. 원인을 찾아 전화로 설명해 줬더니 고맙다는 말 뒤로 소식이 없어요. 손님에게 가장 필요했던 것이 바로 그 설명이었을 수 있습니다.',
    lesson:'대표님에게는 일을 시작하기 전의 준비지만, 손님에게는 오래 막혀 있던 판단을 끝낼 단서예요. 진단과 실행을 나누면 지식에 값을 붙이는 일이 쉬워집니다.',
    choice:'함께 만든 진단서를 다른 거래처 교육에 쓰고 싶다는 요청이 들어오면, 사용 범위와 대가를 누가 정할까요?',
    end:'다음 상담에서는 어디까지 문제를 듣고, 어디부터 해결 순서를 정리해 드리는지 먼저 알려 주세요.'
  },
};

const won = (n:number)=>n.toLocaleString('ko-KR')+'원';
export function ownerBook(c:Chart, rhythm:OwnerCycle, quote:QuoteExample, focus:Focus|null) {
  const r=interpretChart(c), s=ownerStory(c,rhythm,quote.group);
  const scene=cardScene(r,judgeSajang(c).type.group);
  const group=quote.group, story=cases[group], guide=ownerGuide[group], deal=contracts[group], offer=firstOffers[group];
  const il=ILGAN[c.dGan], day=GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
  const price=compareQuote(quote)!;
  const cycle=rhythm.cycle;
  const block=cycle && !cycle.finished ? cycle.blocks[cycle.index] : undefined;
  const next=cycle && block ? cycle.blocks[cycle.index+1] : undefined;
  const [year,second,third]=rhythm.years;
  const firstAnswer:Record<string,string> = {
    方:'먼저 살펴볼 분야는 ‘'+scene.business+'’입니다. 첫 상품으로는 ‘'+offer.name+'’을 권해요. '+offer.evidence,
    財:guide.margin+' '+quote.nextStep,
    決:deal.body+' '+deal.ask,
    人:scene.partnerAdvice+' '+guide.agreement,
    士:year.year+'년에는 ‘'+year.title+'’에 주목하세요. '+year.tip,
  };
  const answers:Record<string,string>={
    ceo:scene.reading,
    'ceo-role':s.role+' '+scene.partnerAdvice,
    bi:scene.reading+' '+guide.limit,
    sik:scene.reading+' '+scene.partnerAdvice,
    jae:guide.margin+' '+guide.limit,
    gwan:scene.partnerAdvice+' '+guide.agreement,
    in:scene.trial+' '+guide.limit,
  };
  const lead=focus && (answers[focus.id] || firstAnswer[focus.mk]);
  return {
    title:story.headline,
    question:lead ? focus?.question : undefined,
    answer:lead || scene.reading,
    chapters:[
      {label:'타고난 기질',title:day+' 일주, 일에서 드러나는 내 성향', paragraphs:[
        story.scene,
        '대표님의 사주에서 나를 나타내는 글자는 '+il.slug+'입니다. 예부터 '+il.image+'에 비유했어요. '+s.story,
        '대표님이 태어난 '+r.season+'의 기운을 사주에서 읽을 때는 ‘'+r.monthStar+'’에 주목합니다. '+monthScenes[r.monthStar],
        '나를 나타내는 글자를 빼고 '+(r.hourKnown?'일곱':'다섯')+' 자리를 세면 '+s.basis.split(' / ')[0]+'입니다. '+(r.leaders.length===1 && r.leaders[0]===r.monthGroup?'태어난 달에서도 같은 기질이 드러나요. 바쁠 때일수록 이 익숙한 방식에 먼저 손이 갈 수 있어요.':s.bridge),
        story.lesson,
      ]},
      {label:'사업운',title:'첫 주문을 부르는 제안', paragraphs:[
        (focus?.mk==='方' && !answers[focus.id]?'':'먼저 살펴볼 분야는 ‘'+scene.business+'’입니다. ')+guide.offer,
        focus?.id==='ceo-role'?s.test:s.role,
        '예를 들어 ‘'+offer.name+'’ 한 건만 먼저 제안한다고 해 볼게요. 처음부터 큰 계약을 꺼내기 부담스러울 때 건넬 수 있는 말입니다.',
        offer.pitch,
        (focus?.mk==='方'?scene.trial:offer.evidence)+' '+guide.limit,
      ]},
      {label:'금전운',title:scene.money, paragraphs:[
        '이제 주문을 받았다고 해 볼게요. '+moneyBasis(r),
        focus?.mk==='財'?scene.example:guide.margin,
        '대표님의 경우 ‘'+quote.work+'’에 주목해 보세요. 가령 '+quote.job+'에 '+won(quote.fee)+'을 받기로 했다면, 직접비 '+won(quote.cost)+'을 빼고 '+won(price.remaining)+'이 남아요.',
        '처음 예상한 '+quote.hours+'시간에 끝내면 시간당 '+won(price.planned)+'입니다. 그런데 '+quote.extra+'시간이 더 들면 같은 거래가 시간당 '+won(price.actual)+'으로 달라져요. 임대료나 세금까지 빼기 전의 가상 계산입니다.',
        '처음의 시간당 금액을 그대로 지키려면 추가분이 '+won(price.additional!)+'입니다. 전부 청구하기 어렵다면 처음 정한 금액으로 어디까지 해 드릴지 먼저 정할 수 있어요. 그 경계가 계약의 출발점입니다.',
      ]},
      {label:'계약운',title:deal.question, paragraphs:[
        focus?.mk==='決'?deal.review:deal.body,
        '중요한 순간은 계약서에 서명하는 날만이 아니에요. 일을 시작한 뒤에 처음과 다른 부탁이 들어오는 날, 다음처럼 물어보세요.',
        focus?.mk==='決'?s.terms:deal.ask,
        deal.close,
        '이 말을 손님에게 직접 하는 사람이 대표님이라면 기준을 지키기 쉽습니다. 다른 사람이 대신 전화를 받는 날에는 어떻게 될까요?',
      ]},
      {label:'동업운',title:scene.partnerQuestion, paragraphs:[
        story.choice,
        focus?.mk==='人'?s.balance:scene.partnerAdvice,
        '동업을 고민한다면 특히 눈여겨볼 행동이 있어요. '+s.partner+josa(s.partner,'과')+' 함께 일할 때 대표님에게 어떤 부담이 돌아오는지 생각해 보세요.',
        s.trial,
        focus?.mk==='人'?'처음 정한 몫을 바꾸고 싶어지는 순간이 어디였나요? 그 상황을 한 줄로 남겨 두면 실제 거래에서 같은 일이 생겼을 때 다시 의논할 수 있어요.':guide.agreement,
      ]},
      {label:'대운과 앞으로 3년',title:'언제 일을 넓히고 무엇을 남길까요?', paragraphs:[
        block?'지금은 '+block.from.y+'년 '+block.from.m+'월 무렵 시작된 '+block.ganjiKo+' 대운입니다. 열 해의 큰 주제는 ‘'+block.title+'’이에요. '+block.tip:
          (cycle?'현재는 계산된 대운 표에 해당하는 기간이 없어요.':'성별을 입력하지 않아 개인 대운의 방향과 시작 시점은 정하지 않았어요.')+' 해마다 바뀌는 운을 중심으로 살펴볼게요.',
        next?'다음 '+next.ganjiKo+' 대운은 '+next.from.y+'년 '+next.from.m+'월 무렵부터로 봅니다. 그때의 주제는 ‘'+next.title+'’입니다. '+(rhythm.years.slice(0,3).some(a=>a.star===next.star)?'아래 세 해 중 이 주제가 먼저 찾아오는 해에 작게 시험해 볼 만합니다.':next.tip):'',
        year.year+'년('+year.name+')에는 '+year.star+josa(year.star,'과')+' '+year.branchStar+'의 흐름을 함께 봐요. '+(focus?.mk==='士'?s.balance:year.tip),
        second.year+'년('+second.name+')에는 ‘'+second.title+'’ 쪽으로 무게가 옮겨갑니다. '+second.tip,
        third.year+'년('+third.name+')의 주제는 ‘'+third.title+'’입니다. '+third.tip,
        '해의 경계는 입춘으로 봅니다. '+(r.hourKnown?rhythm.timeNote:'태어난 시간을 몰라 시주는 제외했어요. 대운이 표시된 경우 시작 시점은 정오 기준의 추정치입니다.'),
      ].filter(Boolean)},
    ],
    closing:story.end+' '+s.month+' 이 질문에 답할 수 있는 최근 거래 한 건부터 살펴보세요.',
  };
}
export type OwnerBook=ReturnType<typeof ownerBook>;
