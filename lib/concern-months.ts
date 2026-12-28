import 'server-only';
import type { Chart } from './engine';
import type { OwnerStage } from './owner-stage';
import { GAN_KO, type Star } from './siksin';
import { ILGAN } from './ilgan';
import type { Concern } from './concern-voice';
import { decisionMonths, type DecisionMonths } from './decision-months';
import { josa } from './josa';
import { family } from './concern-years';

type Month = DecisionMonths[number];
type Moment = {
  star: Star;
  meaning: string;
  free: string;
  preparing: string;
  deeper: string;
  starting: string;
};

// 앞으로 열한 절기월에는 월간 열 글자가 적어도 한 번씩 온다.
// 두 시기는 서로 다른 물음을 살피는 때다. 좋고 나쁜 달을 선정하거나 일정을 바꾸라고 하지 않는다.
const contrast: Record<Concern, [Moment,Moment]> = {
  income: [
    {
      star:'편재', meaning:'거래가 늘어날 때 움직이는 돈',
      free:'새 주문이 반가워도 첫 대금이 오기 전에 다음 준비까지 해야 하는지를 눈여겨보세요.',
      preparing:'첫 손님이 값을 치르기 전에 대표님이 먼저 마련할 돈이 얼마인지 봐 두세요.',
      deeper:'전에 없던 거래는 반가워도 한꺼번에 여러 곳에서 주문을 받으면 먼저 내줄 돈까지 커질 수 있어요.',
      starting:'처음 만난 손님이 큰 주문을 약속해도 실제로 준비에 쓸 수 있는 돈이 언제 들어오는지에 따라 대표님이 먼저 감당할 몫이 달라집니다.',
    }, {
      star:'정재', meaning:'받기로 한 날에 돌아오는 몫',
      free:'약속한 돈이 제날에 들어온 뒤에도 바쁜 만큼 내 몫이 남는지 살피는 때예요.',
      preparing:'같은 조건으로 한 번 더 맡아도 좋을 만큼 내 몫이 남는지가 중요해요.',
      deeper:'지난달에 못 받은 대금이 섞여 있다면 그 돈을 덜어 내야 평소 수입이 보여요.',
      starting:'첫 거래에 큰돈이 오가지 않아도 다시 올 날짜와 치를 값이 정해진다면 정재가 뜻하는 꾸준함에 한발 가까워집니다.',
    },
  ],
  continue: [
    {
      star:'편관', meaning:'거절하기 힘든 책임',
      free:'누군가의 급한 사정 때문에 더 맡은 일을 빼고도 여전히 버거운지 볼 만해요.',
      preparing:'주변에서 기대하는 시작 날짜를 잠시 잊고도 준비할 마음이 남는지 보세요.',
      deeper:'어려운 부탁에 ‘그래도 내가 해야지’ 하는 마음이 앞선다면 그 짐까지 이 일의 본래 무게로 여기지는 않으셨으면 해요.',
      starting:'주변에서 시작 날짜를 자꾸 묻거나 기대를 걸면, 아직 정하지 않은 일도 약속한 듯 무겁게 느껴질 수 있어요. 그 마음에서 한 걸음 물러나 내가 세운 기한이 언제였는지 보세요.',
    }, {
      star:'식신', meaning:'내 속도로 이어 가는 솜씨',
      free:'하루 일을 마친 뒤 내일도 다시 해 보고 싶은 한 가지가 있는지 보세요.',
      preparing:'처음의 설렘이 가신 뒤에도 손이 갈 만한 일인지 한 번 더 해 보면 알 수 있어요.',
      deeper:'손에 익어 편해지고 그 덕에 조금 더 잘하게 되는 일, 하면서 내 생활도 지킬 수 있는 일을 가리킵니다.',
      starting:'처음 해 보는 설렘이 옅어진 다음에도 손이 가고 어제보다 조금씩 나아지는 일이라면 식신의 기운과 잘 맞아요. 꾸준히 준비할 힘을 거기서 찾을 수 있습니다.',
    },
  ],
  trust: [
    {
      star:'비견', meaning:'두 사람이 대등하게 서는 힘',
      free:'어려운 말을 꺼냈을 때도 내 뜻을 물어봐 주는 사람이 누구인지 살펴볼 때입니다.',
      preparing:'서로 다른 방법을 골랐을 때도 내 말에 귀 기울이는 분과 손발을 맞춰 볼 만해요.',
      deeper:'다시 믿으려면 상대가 나와 의논하고 결정하는 모습을 보고 싶을 수 있어요. 그때 내게 묻지 않았던 한마디가 마음에 남는 거지요.',
      starting:'같은 몫을 받기로 한 두 사람도 하루를 쓸 수 있는 사정은 달라요. 서로의 사정을 말한 뒤 일의 순서를 바꿀 수 있는지도 대등함의 한 모습입니다.',
    }, {
      star:'겁재', meaning:'함께 얻은 것을 나누는 일',
      free:'잘됐을 때 가져갈 몫만큼 어려울 때 누가 얼마를 감당할지도 이야기할 수 있는지 보세요.',
      preparing:'같이 준비하던 일이 취소된다면 누가 어디까지 감당할지 말할 수 있는지 봅니다.',
      deeper:'이름은 거칠게 들려도 상대의 속마음을 가리키지는 않아요. 함께한 일의 공과 책임을 같은 기준으로 나누는지를 짚습니다.',
      starting:'첫 주문이 취소돼도 둘이 합의해 쓴 돈을 함께 부담하는 사람에게서 겁재의 협력하는 면이 보입니다.',
    },
  ],
  expand: [
    {
      star:'식신', meaning:'고르게 해낼 수 있는 일의 양',
      free:'손님이 몰리는 날에도 평소와 같은 솜씨를 낼 수 있는지가 확장의 단서예요.',
      preparing:'첫 손님과 마지막 손님이 같은 대접을 받을 수 있는 만큼이 알맞은 첫 규모예요.',
      deeper:'대표님이 마무리를 거들지 않은 날에도 손님이 차이를 느끼지 못했다면 한 사람에게 몰렸던 일이 나뉜 셈이에요.',
      starting:'빈자리를 채울 손님 수를 예상하기 전에, 첫 손님과 같은 정성으로 마지막 분까지 맞을 수 있는 하루가 어느 정도일지 그려 볼 때입니다.',
    }, {
      star:'편재', meaning:'새로운 손님을 만나는 길',
      free:'소개 한 번으로 몰린 손님과, 소개가 끊겨도 따로 찾아오는 손님을 나눠 볼 때예요.',
      preparing:'나와 친분이 없는 분도 찾아올 이유가 있는지 먼저 들어 보세요.',
      deeper:'한 곳에서 큰 주문을 주는 것과 여러 곳에서 서로 다른 까닭으로 찾아오는 것 모두 편재로 읽어요. 다만 그중 한 곳이 쉬는 달에 남을 일은 사뭇 다를 수 있겠지요.',
      starting:'친분으로 한 번 와 보려는 분과 다른 곳에서도 일부러 찾아오려는 분이 있을 수 있습니다. 소개한 사람이 자리를 비운 뒤에도 올 이유가 남는지 들여다보세요.',
    },
  ],
  relief: [
    {
      star:'편관', meaning:'내게 맡겨진 책임',
      free:'여러 일이 한꺼번에 급해 보여도 꼭 내가 오늘 답해야 할 몫이 어디까지인지부터 가려 보세요.',
      preparing:'모두 갖추고 시작해야 한다는 부담을 내려놓을 여지가 있는지 봅니다.',
      deeper:'늘 고비를 넘겨 온 분일수록 남이 짊어질 걱정까지 내가 헤아리느라 아무 일 없는 저녁에도 쉬기 어려울 수 있습니다.',
      starting:'언제 문을 열 거냐는 말이 무겁다면 내 계획보다 주변의 기대가 앞서간 건지도 살펴볼 만해요.',
    }, {
      star:'정인', meaning:'도움을 받아 쉴 여지',
      free:'혼자 알아보던 일을 사정에 밝은 사람과 함께 풀어 볼 때 마음이 먼저 놓일 수 있습니다.',
      preparing:'먼저 해 본 분에게 지금 갖춘 것만으로 무엇을 해 볼 수 있을지 물어볼 때예요.',
      deeper:'내 사정을 잘 아는 사람 한 명, 이미 끝낸 일이라는 기록 한 장이 돈보다 먼저 내 시간을 돌려줄 수 있어요.',
      starting:'정인은 이미 배워 놓은 것을 다시 쓰는 기운이기도 합니다. 먼저 해 본 분이 지금 갖춘 것만으로 가능한 일을 짚어 주면 막연히 더 준비해야 한다는 부담이 줄 수 있어요.',
    },
  ],
  start: [
    {
      star:'정인', meaning:'쌓아 둔 경험을 알아주는 인연',
      free:'예전에 배운 일 가운데 누가 다시 알려 달라고 하는 것이 있는지 돌아보세요.',
      preparing:'대표님을 소개해 주고 싶다고 한 사람이 무슨 일을 맡기고 싶어 했는지 돌아보세요.',
      deeper:'대표님이 하시는 일을 깊이 아는 사람이 전혀 다른 부탁을 할 때는 그분이 알아본 실력을 눈여겨볼 만해요.',
      starting:'다른 분이 대표님을 소개할 때 어떤 경험부터 꺼내는지 들어 보세요. 내가 오래 배워서 이제는 쉽게 여기는 일이, 막 시작한 분에게는 가장 막막한 대목일 수 있어요.',
    }, {
      star:'상관', meaning:'낯익은 불편을 고쳐 보여 주는 힘',
      free:'늘 불편하던 일이 얼마나 바뀌었는지 상대가 제 말로 설명할 수 있으면 첫 제안에 힘이 실려요.',
      preparing:'처음 보는 사람도 어디가 좋아졌는지 알 수 있는 일을 찾아볼 만해요.',
      deeper:'기존 손님이 “그건 다른 사람도 필요할 텐데요” 하며 떠올린 분이 있다면 원래 업종 밖에서도 쓰임을 찾을 수 있습니다.',
      starting:'내가 쉽게 바꾼 한 가지 덕에 손님이 며칠 걸리던 일을 하루에 끝낼 수 있다면 처음 본 사람에게도 그 차이를 보여 주기 좋아요.',
    },
  ],
};

function date(m:Month) {
  const [y,month,d]=m.from.split('-').map(Number);
  return `${y}년 ${month}월 ${d}일 ${m.term}`;
}

const lower: Record<Concern, Record<(typeof family)[Star],string>> = {
  income:{
    비겁:'같이 수고한 사람들 사이에서 어떻게 나누는지', 식상:'내 손이 실제로 얼마나 더 가는지',
    재성:'다음 수입이 들어올 때까지 오늘 쓸 돈이 충분한지', 관성:'일이 끝나고도 남는 책임이 있는지', 인성:'알아보고 설명하는 데 쓴 시간까지 보상받는지',
  },
  continue:{
    비겁:'남의 기대를 내려놓고도 내가 원해서 하는 일인지', 식상:'오래 할수록 내게 편안해지는 일인지',
    재성:'한 달의 수고가 생활에 보탬이 되는지', 관성:'해야 한다는 마음만 앞서는지', 인성:'누군가 옆에 있어 주면 다시 힘이 나는지',
  },
  trust:{
    비겁:'내게 먼저 한 번 물어봐 주는지', 식상:'말한 일을 눈앞에서 끝내 주는지',
    재성:'처음 정한 돈의 쓰임을 서로 아는지', 관성:'불리할 때도 제 책임을 다하는지', 인성:'기억이 다를 때 대조할 기록이 있는지',
  },
  expand:{
    비겁:'한 사람이 온전히 맡을 일이 있는지', 식상:'바쁜 날에도 처음과 같은 솜씨가 나오는지',
    재성:'주문이 뜸한 날에도 쓸 돈이 남는지', 관성:'결정할 권한이 일과 함께 넘어가는지', 인성:'옆에서 배운 사람이 내 손을 덜어 줄 수 있는지',
  },
  relief:{
    비겁:'내 편에서 함께 짐을 질 사람이 있는지', 식상:'잠시라도 본래의 생활로 돌아올 여지가 있는지',
    재성:'들어올 날이 정해진 돈이 있는지', 관성:'이미 책임을 다한 일이 있는지', 인성:'도움을 받아도 되는데 망설인 일은 없는지',
  },
  start:{
    비겁:'혼자서도 결정할 수 있는 첫 일인지', 식상:'생각한 것을 손으로 만들어 보여 줄 수 있는지',
    재성:'도움을 받은 이가 무슨 일에 값을 치를지', 관성:'처음 맡은 약속을 지킬 수 있는지', 인성:'잘 아는 분야에서부터 신뢰를 얻고 있는지',
  },
};

// 절기월의 월간과 일간이 맺는 관계를 육친명만으로 반복하지 않고 오행과 음양으로 확인한다.
// 월간과 지지의 본기는 다른 글자일 수 있으므로 아래 글자의 십성을 대신 쓰지 않는다.
function explainMonth(c:Chart, m:Month, topic:Concern) {
  const me=ILGAN[c.dGan].slug;
  const gan=ILGAN[GAN_KO.findIndex(g=>g===m.name[0])];
  const letter=gan.slug;
  const month=`${date(m)}에 시작하는 ${m.name}월`;
  const top=letter+josa(letter,'은');
  const born=me+josa(me,'이');
  const same=c.dGan%2===0?'양':'음';
  const opposite=same==='양'?'음':'양';
  switch(topic) {
    case 'income':
      return m.star==='편재'
        ? `${month}의 ${top} ${born} 다루는 재성입니다. 두 글자가 모두 ${same}이라 새 거래의 돈을 뜻하는 편재로 읽어요.`
        : `${month}의 ${top} ${born} 다루는 재물의 기운이에요. 일간과 음양이 달라 정해진 대가를 뜻하는 정재로 봅니다.`;
    case 'continue':
      return m.star==='편관'
        ? `${month}의 ${top} ${me}${josa(me,'을')} 다스리는 기운입니다. 둘 다 ${same}이라 감당하는 힘을 시험하는 편관으로 봅니다.`
        : `${month}의 첫 글자 ${top} ${born} 기운을 보태는 쪽이에요. 둘 다 ${same}이어서 손에 익은 재주를 뜻하는 식신으로 봅니다.`;
    case 'trust':
      return m.star==='비견'
        ? `${month}에는 대표님의 일간과 똑같은 ${letter}${josa(letter,'이')} 앞에 옵니다. 오행과 음양이 같은 이 관계가 비견이에요.`
        : `${month}의 ${top} ${me}${josa(me,'과')} 같은 오행이지만 음양이 달라요. ${same}과 ${opposite}이 나란히 서는 이 관계를 겁재라고 합니다.`;
    case 'expand':
      return m.star==='식신'
        ? `${month}에는 ${born} 기운을 보태는 ${letter}${josa(letter,'이')} 옵니다. 음양까지 같으니 꾸준히 결과를 내는 식신입니다.`
        : `${month}에는 ${born} 다루는 오행의 ${letter}${josa(letter,'이')} 앞에 서요. 둘 다 ${same}인 이 관계를 판로를 넓히는 편재로 읽습니다.`;
    case 'relief':
      return m.star==='편관'
        ? `${month}에 주목한 까닭은 ${me}${josa(me,'을')} 다스리는 ${letter}${josa(letter,'이')} 앞에 오기 때문이에요. 음양이 같아 책임의 무게를 뜻하는 편관으로 읽습니다.`
        : `${month}에는 ${me} 일간을 돕는 ${letter}${josa(letter,'이')} 옵니다. 돕는 힘 가운데 음양이 서로 다른 쪽을 정인이라고 해요.`;
    case 'start':
      return m.star==='정인'
        ? `${month}의 첫 글자 ${top} ${me}${josa(me,'을')} 도와주고 음양은 서로 다릅니다. 그동안 배운 힘을 뜻하는 정인이지요.`
        : `${month}의 ${top} 대표님의 ${me} 일간에서 기운을 받습니다. 두 글자의 음양이 달라 새 방법을 제안하는 상관으로 읽어요.`;
  }
}

function detail(c:Chart, m:Month, point:Moment, topic:Concern, starting:boolean, first:boolean) {
  const message=starting?point.starting:point.deeper;
  const reason=explainMonth(c,m,topic);
  if(first)return reason+' '+message;
  const center=m.star===m.branch
    ? `아래 글자 ‘${m.branchName}’에도 ${m.star}${josa(m.star,'이')} 거듭 보이니`
    : `아래 글자 ‘${m.branchName}’의 중심에는 ${m.branch}${josa(m.branch,'이')} 있어`;
  return `${reason} ${message} ${center} ${lower[topic][family[m.branch]]}도 함께 보세요.`;
}

// 유료 본문의 두 절기월과 같은 월간 기준을 쓴다. 계약은 서명과 수금 순서를 고정하지 않는다.
export function comparisonMonths(c:Chart,today:string,topic:Concern|'contracts'){
  const targets:Star[]=topic==='contracts'?['정관','정재']:contrast[topic].map(p=>p.star);
  const future=decisionMonths(c,today).slice(1);
  return targets.map(star=>future.find(m=>m.star===star)!)
    .sort((a,b)=>a.from.localeCompare(b.from));
}

export function comparisonDates(c:Chart,today:string,topic:Concern|'contracts'){
  return comparisonMonths(c,today,topic).map(({from,term,star})=>({from,term,star}));
}

export function monthsFor(c:Chart,today:string,topic:Concern,stage?:OwnerStage) {
  const [current,...future]=decisionMonths(c,today);
  const markers=contrast[topic].map(point=>({
    point, month:future.find(m=>m.star===point.star)!,
  })).sort((a,b)=>a.month.from.localeCompare(b.month.from));
  const [{month,point},later]=markers;
  const start=stage==='starting';
  const now=contrast[topic].find(p=>p.star===current.star);
  const free=start?point.preparing:point.free;
  const next=`${date(month)}에 시작하는 ${month.name}월`;
  const intro=now
    ? `지금 ${current.name}월의 ${now.star}${josa(now.star,'은')} ${now.meaning}${josa(now.meaning,'을')}, ${next}의 ${point.star}${josa(point.star,'은')} ${point.meaning}${josa(point.meaning,'을')} 뜻해요.`
    : `${next}에는 ${point.meaning}${josa(point.meaning,'을')} 뜻하는 ${point.star}${josa(point.star,'이')} 들어옵니다.`;
  // 형편이 언제 나아질지 묻는 분께는, 부담을 짚는 달만 남기고 답을 끊지 않는다.
  const clue=topic==='relief'&&point.star==='편관'&&!now
    ? `${next}의 편관은 내게 쏠린 책임을 살피는 기운이에요. ${date(later.month)}부터는 ${later.month.name}월의 정인에서 남의 도움을 받아 한숨 돌릴 여지를 읽습니다.`
    : intro+' '+free;
  const paid=markers.map(({month,point},i)=>({
    year:month.year, text:detail(c,month,point,topic,start,i===0),
  }));
  return {clue,paid};
}
