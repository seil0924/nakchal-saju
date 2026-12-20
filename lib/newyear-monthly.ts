import 'server-only';
import type { Chart } from './engine';
import type { DecisionMonths } from './decision-months';
import type { OwnerCycle } from './owner-cycle';
import { GAN, GAN_EL, ZHI } from './manse-core';
import { ILGAN, stemStar } from './ilgan';
import { GROUPS, HIDDEN_STEMS } from './saju-interpretation';
import { GAN_KO, ZHI_KO, type Star } from './siksin';
import { josa } from './josa';
import { completedTrios } from './newyear-trios';

type Month = DecisionMonths[number];
type Place = '연'|'월'|'일'|'시';
type House = {place:Place; g:number; z:number};
type Group = ReturnType<typeof completedTrios>[number];

const clash = ['자오충','축미충','인신충','묘유충','진술충','사해충'];
const union = ['자축합','자축합','인해합','묘술합','진유합','사신합','오미합','오미합','사신합','진유합','묘술합','인해합'];
const stemPairs = ['갑기합','을경합','병신합','정임합','무계합'];
const elements = ['목','화','토','금','수'];
const plus = (s:string) => s+josa(s,'과');
const subject = (s:string) => s+josa(s,'이');
const topic = (s:string) => s+josa(s,'은');
const object = (s:string) => s+josa(s,'을');
const main = (z:number) => HIDDEN_STEMS[z].at(-1)!;
const place = (hs:House[]) => hs.map(h=>h.place+'지').join('·');
const positions = (hs:House[]) => hs.map(h=>h.place+'주').join('·');

// 어느 기둥이 실제로 그 달과 만났는지에 따라 질문의 상대가 달라진다.
// 연주에서는 오래된 인연, 월주에서는 일터, 일주에서는 내가 감당할 날과 가까운 사이,
// 시주에서는 내 손을 떠난 뒤의 책임과 뒤에 남길 일을 묻는다. 사업 사례는 예시다.
const questions:ReadonlyArray<Record<Place,string>> = [
  {
    연:'해가 바뀌어도 예전 단가로 견적을 쓰는 곳이 있나요? 처음 내게 일감을 건네준 고마움이 몇 년째 같은 금액으로 남아 있을지 모릅니다.',
    월:'지난해 막판에 “이것까지만 하고 닫자”던 날을 떠올려 보세요. 올해도 그 시간에 손님을 받으려면 누가 몇 시에 퇴근하게 될까요?',
    일:'다 끝난 일인데도 식구들 앞에서 걸려 오는 전화만큼은 마음 편히 받지 못했다면, 새해 첫 견적에 어느 날까지 연락을 받을지도 담아볼 만해요.',
    시:'작년에 끝낸 일을 새로 맡은 분이 “이것만 한 번 더 알려 주세요” 하실 수 있지요. 내 설명이 몇 번이나 더 있어야 비로소 끝나는 일인지가 올해 첫 견적의 단서입니다.',
  },
  {
    연:'소개해 주신 분이 “내가 얘기 다 해 놨어”라고 하면 거절하기 더 어렵지요. 새 손님은 어떤 조건까지 전해 들었는지 먼저 물어보면 어떨까요?',
    월:'처음 맡는 일이 들어오면 평소 하던 일 하나를 제일 잘하는 사람이 자리를 비우게 됩니다. 그 빈자리를 누가 메울 수 있느냐에 따라 받을 수 있는 일의 크기도 달라져요.',
    일:'“이번 한 번만 맞춰 주시면 계속 드릴게요.” 그 말에 미루려는 약속이 있다면 어느 쪽에서 먼저 날짜를 잡았는지 돌아보세요. 이미 내게 일을 맡긴 분도 있습니다.',
    시:'새 거래가 다음 주문으로 이어진다면 첫 주문에 쏟은 만큼 매번 공을 들일 수 있을까요? 이번 한 번만 해 드리는 일은 처음부터 그 뜻을 전하는 편이 서로 편합니다.',
  },
  {
    연:'“아는 사이에 돈 얘기를 어떻게 해.” 소개한 분이 마음에 걸리면 실제로 돈을 보내는 분께 청구서가 언제 도착했는지부터 물어볼 수 있습니다.',
    월:'일이 끝난 날을 현장에서는 아는데 사무실에서는 며칠 뒤에야 아는 경우가 있지요. 한 달 마감선을 넘겼다면 그 며칠 때문에 수금이 한 달 늦어졌을 수도 있어요.',
    일:'돈이 들어오면 맨 먼저 누구에게 보내시나요? 이번에도 자기 몫이 맨 뒤라면 일을 맡을 때 내 하루를 얼마로 셈했는지부터 떠올려 보세요.',
    시:'일을 넘긴 뒤 한 분은 끝났다고 하고 한 분은 아직 배울 게 남았다고 합니다. 마지막 설명을 마친 날이 잔금의 기준이라면 누가 그날을 확인해 줄까요?',
  },
  {
    연:'오랜 거래처가 새 사람을 소개할 때 무슨 말로 대표님을 소개하나요? 예전 주력 상품만 이야기한다면 올해 맡고 싶은 일 한 가지를 알려드릴 기회입니다.',
    월:'첫 석 달 동안 매번 뒤로 밀린 일이 있다면 누가 시작을 허락해 줘야 하는 일인지 보세요. 대표님의 대답 하나를 기다리느라 생긴 빈 시간일 수 있습니다.',
    일:'급한 일을 내 이름으로 받아 줄 때마다 정작 내가 하려던 일은 어디로 갔을까요? 지난달에 두 번 미룬 약속이 그 대답일 수 있어요.',
    시:'뒤를 맡길 사람을 정했다고 생각했는데 여전히 손님은 내게만 묻는다면, 그분이 직접 답해도 좋을 질문 하나를 손님 앞에서 넘겨 보세요.',
  },
  {
    연:'처음 거래를 튼 분은 잘 알던 약속도 새 담당자에게는 낯설 수 있어요. 지난번에 서류 없이 해 드린 일이 이번에는 어디까지 포함되는지 물어보면 어떨까요?',
    월:'계약서를 쓴 분과 현장에 올 분이 다르다면 두 분께 같은 질문을 해 보세요. “마지막 날 무엇이 돼 있어야 마쳤다고 보시나요?”',
    일:'말이 잘 통하는 분과 일할 때 오히려 꺼내기 어려운 말이 있지요. “중간에 방향이 바뀌면 이미 한 일은 어디까지 쳐 주실 수 있을까요?”',
    시:'손님이 인수한 뒤에도 마음에 걸려 한 번 더 가는 일이 있나요? 첫 방문이 서비스라면 두 번째 방문부터 누가 비용을 맡는지도 함께 합의할 만해요.',
  },
  {
    연:'지난여름에 가장 바쁜 날에도 기다려 주신 단골이 있다면 그분이 무엇을 믿고 기다렸는지 궁금해집니다. 올해도 지키고 싶은 약속이 거기 있을 수 있어요.',
    월:'일이 몰리면 새 손님은 며칠 기다렸는지 바로 말해 주지만 오래된 손님은 말없이 돌아서기도 합니다. 바빴던 주에 다시 걸지 못한 전화가 있었나요?',
    일:'작년 이맘때도 가장 먼저 줄인 시간이 내 잠이나 식사 시간이었다면, 이번에는 어느 주문 한 건부터 날짜를 달리 잡을 수 있을까요?',
    시:'작년의 실수를 이번에는 일찍 알아챘다면 어떤 낌새가 먼저 보였나요? 뒤를 맡은 분에게는 해법보다 그 낌새 하나가 더 귀할 수 있습니다.',
  },
  {
    연:'소개 한 번의 고마움과 그 뒤 일 년 내내 손님을 챙긴 수고를 같은 몫으로 봐야 할까요? 두 번째 주문이 들어오기 전에 이야기하기 좋은 주제입니다.',
    월:'두 사람이 나눠 하기로 했는데 마지막 점검은 늘 한 사람 차지였다면 같이 끝낸 날보다 각자 집에 간 시간을 떠올려 보세요. 서로 느낀 수고가 왜 달랐는지 보입니다.',
    일:'함께 시작할 때의 반반이 지금도 공평하게 느껴지시나요? 일감이 없는 날에도 누가 사무실을 지켜 왔는지까지 이야기해 보면 답이 달라질 수 있어요.',
    시:'일을 가르쳐 놓고 마지막에 다시 내 손으로 끝낸 날이 있다면 처음 갈라진 대목을 보세요. 손이 서툴렀던 걸까요, 혼자 정할 권한이 없던 걸까요?',
  },
  {
    연:'몇 해 전 손님이 예전과 똑같이 해 달라고 할 때 그분이 기억하는 건 당시의 값일까요, 대표님이 끝까지 챙겨 준 한 가지일까요?',
    월:'여름을 지나며 몇 번이나 되돌아온 주문 한 건을 떠올려 보세요. 같은 부분을 매번 고쳤다면 처음에 보여 드린 견본 어디에서 기대가 달라졌을까요?',
    일:'누군가 “사장님이 직접 해 주시는 거죠?” 하고 물으면 고맙기도, 덜컥 겁이 나기도 하지요. 어느 한 단계만큼은 직접 해야 나도 안심되는지 떠올려 보세요.',
    시:'대표님이 자리를 비운 날에도 칭찬을 받은 일이 있었나요? 손님이 지난번과 똑같이 좋았다고 한 부분은 이제 다른 분께 맡겨 볼 근거가 됩니다.',
  },
  {
    연:'소개로 온 첫 손님이 다른 한 분을 데려왔다면 두 분에게 어떤 값으로 이야기하셨나요? 고마워서 한 번 빼 드린 값이 소개할 때마다 기준이 되기도 합니다.',
    월:'다들 불편하다고 하던 일을 누군가 나서서 고쳤다면, 그 덕에 매일 남는 시간은 누구에게 돌아갔을까요? 다음에 다시 나서 줄 마음은 거기에서 갈릴 수 있어요.',
    일:'고생했다는 말은 들었는데 정산이 끝나고도 섭섭한 마음이 남는다면, 부탁을 받던 날 어느 대목에서 값을 말하기 어려웠는지 떠올려 보세요.',
    시:'처음에 같이 일하던 사람이 빠진 뒤에도 손님과의 약속은 남습니다. 그 뒤에 들어갈 시간을 미리 나눠 보았다면 오늘 나눌 몫은 어떻게 달라질까요?',
  },
  {
    연:'몇 년째 다시 찾아오는 손님에게 이번에는 “처음에 저희를 어떻게 알고 오셨나요?” 하고 물어보세요. 지금도 그 이유로 찾아오시는지가 더 궁금한 달입니다.',
    월:'다음에도 같은 조건을 원하시면 지난번 가장 오래 걸린 하루를 떠올려 보세요. 준비가 늦어 대기한 반나절도 다시 생길 수 있는 조건인가요?',
    일:'일은 잘 끝났는데 같은 조건으로 또 맡고 싶지는 않았던 거래가 있나요? 그때 빠졌던 내 수고 한 가지에 이번에는 어떤 값을 적고 싶으세요?',
    시:'한 차례 납품한 뒤에야 보이는 비용이 있습니다. 지난번 손님이 세 달 뒤 부탁한 일까지 넣으면 이번에 제안할 유지 비용은 얼마일까요?',
  },
  {
    연:'한동안 뜸했던 분이 처음 맡겼던 일을 다시 떠올려 보세요. 그때 끝내 해결하지 못한 점이 지금은 가능하다면 안부를 묻기 좋은 이유가 됩니다.',
    월:'올해 손님한테 가장 여러 번 설명한 부분이 무엇이었나요? 처음 건넨 안내 한 줄을 바꾸면 같은 오해를 덜 수 있는지 살펴볼 만합니다.',
    일:'한 해 가까이 미뤄 둔 말이 있다면 “다음에도 같은 방식으로 할 수 있을까” 하고 자신에게 물어보세요. 어렵다면 그 이유가 상대에게 먼저 건넬 말이 될 수 있어요.',
    시:'내가 없을 때 들어온 어려운 질문 하나를 누구에게 넘겨야 할지 몰랐던 적이 있나요? 그 질문에 답하는 모습을 한 번 함께 보는 것도 좋은 인수인계가 됩니다.',
  },
  {
    연:'처음 일감을 건네준 분께 연말 인사를 드릴 때 어떤 손님이 오래 남았는지 말씀드려 보세요. 또 소개하고 싶어도 누구를 만나게 해 줄지 몰랐을 수 있거든요.',
    월:'장부는 마감했는데 현장에는 끝낼 일이 남아 있다면 해를 넘겨 나갈 품삯을 보세요. 올해 실적으로 적은 일에서 얼마가 남았는지 다시 보일 수 있습니다.',
    일:'올해 가장 큰 거래를 한 손님과 내년에 가장 먼저 뵙고 싶은 분이 같은가요? 다르다면 내 시간을 존중해 준 방식에도 단가 못지않은 값이 있었겠지요.',
    시:'연말에 받은 돈 중 내년에 일해서 갚아야 할 선금은 얼마인가요? 그 일을 맡아 줄 사람과 시간을 빼 두면 오늘 통장에서 실제로 쓸 수 있는 몫이 달라집니다.',
  },
];

const impressions = {
  충:{연:'처음 맺은 인연과 지금 사정이 엇갈리는 대목입니다.', 월:'늘 해 온 순서와 이번에 받은 조건이 어긋나는 지점을 봅니다.', 일:'먼저 잡아 둔 내 약속과 새 요구가 부딪히는 장면으로 읽습니다.', 시:'내 손을 떠난 뒤에야 의견이 갈릴 수 있는 부분을 봅니다.'},
  합:{연:'오래된 인연이 지금의 거래에 닿는 자리예요.', 월:'익숙한 역할을 다른 사람과 나눠 맡는 쪽으로 읽어 봅니다.', 일:'뜻이 잘 맞으면 아직 묻지 않은 조건도 같다고 여기기 쉬워요.', 시:'지금 함께한 일이 다음 약속까지 이어지는 쪽을 봅니다.'},
  반복:{연:'처음 일을 시작할 무렵 맺은 인연을 다시 돌아볼 때예요.', 월:'평소 일터에서 당연하게 해 온 일이 눈에 들어오는 달입니다.', 일:'스스로 편하다고 여겨 온 방식을 다시 들여다볼 만합니다.', 시:'앞으로도 오래 남겨 두고 싶은 일에 마음이 쓰일 수 있습니다.'},
};

const area:Record<Place,string> = {연:'오래된 인연', 월:'일터에서 익힌 방식', 일:'내가 지킬 약속', 시:'다음 사람에게 넘겨줄 일'};
const intent:Record<Star,string> = {
  비견:'내가 정할 범위', 겁재:'나눠 맡은 몫', 식신:'되풀이할 수 있는 솜씨', 상관:'새로 제안한 방법', 편재:'낯선 거래',
  정재:'약속한 대가', 편관:'갑자기 떠안은 일', 정관:'지키기로 한 조건', 편인:'아직 풀리지 않은 의문', 정인:'배워서 물려주는 힘',
};

const direction:Record<typeof GROUPS[number],string>={
  비겁:'비슷한 솜씨를 갖춘 사람이 여럿 모였다면 처음 온 손님은 누구를 찾게 될까요? 손님에게 가게 이름과 개인 이름 중 어느 쪽이 남는지 궁금해지는 때예요.',
  식상:'해 본 일이 쌓이면서 처음엔 어렵던 일도 금방 끝낼 수 있게 됩니다. 그런데 시간이 줄었다고 값까지 내렸다면 내 경험으로 번 시간을 지금 누가 쓰고 있을까요?',
  재성:'한 곳에서 반복해서 들어오는 주문이라면 그곳이 한 달 쉬었을 때를 그려 보세요. 그 한 달에도 물건을 받아 줄 다른 손님이 있느냐에 따라 같은 매출의 무게가 달라질 수 있어요.',
  관성:'한 사람과 잘 맞춰 온 방식도 여러 곳에서 같은 조건으로 부탁하면 버거워집니다. 한꺼번에 들어와도 지킬 수 있는 약속의 범위는 어디까지일까요?',
  인성:'오래 배운 사람이 맡던 일을 처음 온 분도 해낼 수 있는지 보세요. 말로는 쉬워도 막상 해 보면 멈추게 되는 지점이 내 경험의 값입니다.',
};

const themes = {
  비겁:['동료와 나의 힘을 함께 보는 비겁','혼자라면 버거울 일이 여럿이라 쉬워질 때, 누가 자리를 비워도 되는지까지 보면 각자의 몫이 보입니다.'],
  식상:['기술과 말로 내 실력을 보여 주는 식상','솜씨가 드러날수록 “그것도 해 주세요”라는 말이 따라올 수 있어요. 처음 보여 준 것 중 어디까지가 원래 값에 든 일일까요?'],
  재성:['거래와 대금의 흐름을 보는 재성','계약금으로 200만 원을 받고 재료비로 400만 원을 냈다면 내 돈이 200만 원 들어갑니다. 잔금을 받기 전에 같은 조건으로 한 건 더 맡으면 내 돈이 400만 원 묶여요. “두 번째 주문을 시작하는 날, 첫 주문에서 끝낸 분량만큼 먼저 정산할 수 있을까요?”'],
  관성:['약속을 지키고 책임을 맡는 관성','대표님 이름을 믿고 일을 주셨다면, 그 이름으로 책임져야 하는 마지막 날도 두 분이 똑같이 알고 계실까요?'],
  인성:['배운 것과 그 증거를 남기는 인성','어려운 일을 해결했다는 사실을 다른 사람도 알아볼 만한 기록이 있나요? 한 장의 작업 사진이 긴 설명을 대신할 때도 있습니다.'],
};

// 일지와의 합·충·반복은 언제나 표시한다. 그 밖에는 한 글자가 여러 자리에 있으면
// 위치를 함께 적고, 설명은 한 가지 사례에 집중한다. 출생 월지의 반복은 본문에서 따로 다룬다.
function branchContact(houses:House[], z:number, g:number) {
  const direct = (a:number) => Math.abs(a-z)===6?'충':(a+z)%12===1?'합':a===z?'반복':null;
  const hits=houses.filter(h=>direct(h.z) && !(h.place==='월'&&h.z===z));
  const focus = hits.find(h=>h.place==='일') ?? hits.find(h=>direct(h.z)==='충')
    ?? hits.find(h=>direct(h.z)==='합') ?? hits[0];
  if(!focus)return;
  const n=ZHI_KO[focus.z], b=ZHI_KO[z];
  const where=place(houses.filter(h=>h.z===focus.z));
  const kind=direct(focus.z)!;
  const day=focus.place==='일';
  const pair=plus(where+' '+n)+' 이달의 '+b;
  let line:string;
  if(kind==='충'){
    line=day?subject(pair)+' 마주 보는 충, 곧 '+clash[z%6]+'입니다.':pair+' 사이에 '+clash[z%6]+'이 있습니다.';
  }else if(kind==='합'){
    line=day?topic(pair)+' '+union[z]+'이라는 육합을 이룹니다.':pair+' 사이에 육합인 '+union[z]+'이 있습니다.';
  }else{
    line=day?'일지와 이달의 지지가 모두 '+n+'입니다.':'이달의 '+subject(b)+' 원국의 '+where+'에도 있습니다.';
  }
  if(kind==='반복' && focus.g===g){
    const pillar=GAN_KO[g]+n;
    line+=' 윗글자까지 같은 '+pillar+' '+plus(focus.place+'주')+' '+pillar+'월이 겹칩니다.';
  }
  return {line,hint:impressions[kind][focus.place],focus,kind};
}

// 甲己·乙庚·丙辛·丁壬·戊癸 중 실제로 마주하는 두 천간만 본다. 합화는 추정하지 않는다.
function stemContact(houses:House[], m:Month, g:number, index:number) {
  const matches=houses.filter(h=>Math.abs(h.g-g)===5);
  if(!matches.length)return;
  const part=matches.find(h=>h.place==='일')??matches[0];
  const from=matches.length===1&&part.place==='일'?ILGAN[part.g].slug+' 일간':
    '원국의 '+positions(matches)+'에 있는 '+ILGAN[part.g].slug;
  const pair=stemPairs[g%5], word=ILGAN[g].slug;
  // 11·12월에는 1·2월의 신금과 임수가 돌아온다. 같은 합의 정의를 되풀이하지 않는다.
  const text=index>=10 ? (index-9)+'월에 '+plus(from)+' '+object(pair)+' 맺은 '+subject(word)+' '+m.name+'월에 돌아옵니다.':
    topic(m.name+'월의 '+word)+' '+plus(from)+' 천간합인 '+object(pair)+' 맺습니다.';
  const subjectOfMonth='‘'+intent[m.star]+'’';
  const hint=index>=10?'그때와 지금, '+object(area[part.place])+' 두고 달라진 점이 있나요?':
    part.place==='일'?subjectOfMonth+'에 유난히 내 마음이 가는 자리예요.':
    plus(area[part.place])+' '+subject(subjectOfMonth)+' 서로 맞물리는 장면을 떠올려 보세요.';
  return {text,part,hint};
}

function groupContact(c:Chart, group:Group, z:number, houses:House[]) {
  const [first,other]=group.branches.filter(b=>b!==z).map(b=>place(houses.filter(h=>h.z===b))+' '+ZHI_KO[b]);
  const source=plus(first)+' '+other+'에 이달의 '+subject(ZHI_KO[z])+' 더해져 ';
  const name=group.kind==='삼합'?'삼합인 '+group.name+' '+elements[group.el]+'국':group.name+' 방합';
  const size=GROUPS[(group.el-c.dayMasterEl+5)%5];
  const [meaning,story]=themes[size];
  const basis=source+name+'의 세 글자가 모입니다. '+ILGAN[c.dGan].slug+' 일간에게 '+topic(elements[group.el])+' '+meaning+'입니다.';
  return {basis,story:group.kind==='삼합'?story:direction[size]};
}

const pressures:Record<Star,string>={
  비견:'비견의 힘으로 내가 정해 오던 단가와 납기를 이번에도 내 뜻대로 지킬 수 있을까요?',
  겁재:'겁재에서 살피는 동료의 몫이 걸립니다. 함께 일하기로 했던 분이 바빠지면 누구의 일이 늘어날까요?',
  식신:'식신으로 다져 온 평소 솜씨가 바쁜 날에도 그대로 나오는지 살필 때입니다.',
  상관:'상관은 낯익은 방식에도 의문을 품습니다. 처음에는 편리했던 예외가 지금도 도움이 될까요?',
  편재:'편재에서 보던 새 거래가 단골의 시간을 밀어내고 있지는 않은지 궁금해집니다.',
  정재:'정재에서 짚는 건 꾸준한 입금입니다. 약속한 날이 늦어지더라도 지킬 수 있는 지출부터 살펴보세요.',
  편관:'편관의 책임이 무겁다면 지금껏 급한 일을 맡아 주던 한 분이 쉴 때가 되지는 않았는지 보세요.',
  정관:'정관에서는 약속을 나눈 상대를 봅니다. 이번에 바뀐 조건도 처음 서명한 분이 확인하셨을까요?',
  편인:'편인에서 읽는 건 한 번 더 짚어 보는 마음이에요. 지난번에 통했던 방법을 이번에도 써도 좋을까요?',
  정인:'정인에서 보는 가르침을 떠올려 보세요. 내가 배울 때와 지금 일을 배우는 분의 사정이 같을까요?',
};

// 월주가 시작되는 달과 대운이 겹칠 때만 본다. 현재 나이나 조회일에 따라 내용이 바뀌지 않는다.
// 1·2월은 무료 서문이고 교운월은 근사값이므로 둘 다 대운을 특정하지 않는다.
function cycleContact(rhythm:OwnerCycle, m:Month, z:number, index:number) {
  if(index<2 || !rhythm.cycle)return '';
  const t=Number(m.from.slice(0,4))*12+Number(m.from.slice(5,7));
  const margin=rhythm.cycle.estimated?2:0;
  const block=rhythm.cycle.blocks.find(b=>{
    const start=b.from.y*12+b.from.m;
    return start+margin<t && t<start+120-margin;
  });
  if(!block)return '';
  const cycleZ=ZHI.findIndex(v=>v===block.ganji[1]);
  const stem=block.star, what=intent[stem];
  const source=block.ganjiKo+' 대운의 '+ZHI_KO[cycleZ];
  if(Math.abs(cycleZ-z)===6){
    return plus(source)+' '+m.name+'월의 '+subject(m.branchName)+' '+clash[z%6]+'으로 만납니다. '+pressures[stem];
  }
  if(cycleZ===z) {
    if(block.ganjiKo===m.name)return '대운과 이달의 두 글자가 모두 '+m.name+'입니다. 열 해에 걸쳐 살피는 '+stem+'의 주제인 ‘'+what+'’'+josa(what,'이')+' 한 달에도 고스란히 겹칩니다.';
    return subject(source)+' 이달에도 옵니다. 대운의 '+stem+'에서 읽은 ‘'+what+'’에 '+m.name+'월의 ‘'+intent[m.star]+'’까지 감안해도 같은 결정을 내리실까요?';
  }
  return '';
}

// 순서대로 비겁·식상·재성·관성·인성. 월지 본기를 행으로, 이달의 천간을 열로 대조한다.
type Family=typeof GROUPS[number];
const compare:Record<Family,Record<Family,string>>={
  비겁:{
    비겁:'내가 주도하고 싶은 일과 동료가 자청하는 일이 겹칠 수 있어요.',
    식상:'혼자 내린 판단을 다른 사람도 따라 해 볼 수 있도록 보여 줄 차례예요.',
    재성:'둘이 의논해 정한 값에서 각자 얼마나 가져가는지가 눈에 들어옵니다.',
    관성:'내 방식대로 하고 싶은 마음이 상대와 정한 약속 안에서 어디까지 가능한지 볼 때입니다.',
    인성:'혼자 궁리해 낸 방법도 누구에게 처음 배웠는지 돌아보면 고칠 대목이 보일 수 있어요.',
  },
  식상:{
    비겁:'결과물을 보고 찾아온 손님이 만든 사람까지 직접 만나고 싶어 하는 장면을 떠올려 보세요.',
    식상:'솜씨를 보일 기회가 늘면 다들 잘한다고 하는 일과 내가 더 하고 싶은 일이 달라질 수 있어요.',
    재성:'샘플을 써 본 분이 실제로 주문하려면 무엇이 달라져야 할지 궁금해집니다.',
    관성:'바로 손부터 대고 싶을 만큼 잘 아는 일도 먼저 받아 둘 허락이 있을지 봅니다.',
    인성:'내가 하면 금세 끝날 일을 다른 사람이 익힐 때까지 기다려 주는 데 품이 드는 달이에요.',
  },
  재성:{
    비겁:'얼마에 팔지를 정하고 나면 누구에게 얼마를 줄지도 생각하게 됩니다.',
    식상:'정해진 값 안에서 어디까지 해 드릴 수 있는지 손님이 볼 수 있게 보여 줄 때예요.',
    재성:'주문을 받은 날과 실제로 입금되는 날 사이에 쓸 돈까지 눈에 들어옵니다.',
    관성:'일이 클수록 대금과 함께 따라오는 책임도 무겁게 느껴질 수 있지요.',
    인성:'가장 오래 알아본 일이 실제로 비용을 줄였는지 되짚어 볼 만합니다.',
  },
  관성:{
    비겁:'정해진 절차를 따르던 사람에게 직접 판단해 달라는 부탁이 오는 경우를 생각해 보세요.',
    식상:'늘 지키던 규칙도 직접 일해 본 사람이 불편을 짚어야 바뀌는 법이지요.',
    재성:'오랫동안 약속을 지켜 쌓은 신용이 새 일감으로 이어진다면 그때의 수고를 얼마로 봐야 할까요?',
    관성:'두 곳에서 각자의 원칙을 지켜 달라고 할 때 어느 쪽과 먼저 합의했는지 보게 됩니다.',
    인성:'어렵게 맡아 끝낸 일이 다른 사람의 첫 수업이 될 수 있습니다.',
  },
  인성:{
    비겁:'남에게 배운 대로 하던 일도 내가 직접 이름을 걸면 기준이 달라질 수 있어요.',
    식상:'열 번 설명하던 일을 눈앞에서 한 번 보여 주는 편이 마음 편할 때입니다.',
    재성:'공들여 알아낸 답을 내주는 데까지 들인 시간이 제값을 받는지 돌아볼 때예요.',
    관성:'경험 많은 분의 조언 한마디가 미처 생각하지 못한 책임을 일깨워 줄 수 있습니다.',
    인성:'오래 살핀 일을 다른 사람에게 설명하다 보면 정작 아직 모르는 게 무엇인지 보입니다.',
  },
};

// 특별한 합충이 없는 달에는 억지로 짝을 만들지 않는다. 천간의 재등장이나
// 태어난 달의 본기와 이번 달의 천간을 대조하여 사례가 나오는 근거를 보여 준다.
function ordinaryMonth(c:Chart, houses:House[], m:Month,g:number) {
  const same=houses.filter(h=>h.g===g);
  if(same.length){
    const cell=same[0];
    const label=subject(m.name+'월의 '+ILGAN[g].slug);
    return {line:label+' 원국의 '+positions(same)+'에도 보입니다. '+topic(area[cell.place])+' ‘'+intent[m.star]+'’'+josa(intent[m.star],'을')+' 기준으로 돌아보세요.',where:cell.place};
  }
  const base=stemStar(c.dGan,main(c.mZhi));
  const where:Place='월';
  const then=GAN_EL[main(c.mZhi)], now=GAN_EL[g];
  const group=(element:number)=>GROUPS[(element-c.dayMasterEl+5)%5];
  const change=compare[group(then)][group(now)];
  const line=base===m.star?'월지 '+ZHI_KO[c.mZhi]+'의 중심 기운과 '+m.name+'월의 윗글자에서 모두 '+object(base)+' 읽습니다. '+change:
    '월지 '+ZHI_KO[c.mZhi]+'에서 읽은 '+plus(base)+' '+m.name+'월의 '+object(m.star)+' 함께 봅니다. '+change;
  return {line,where};
}

export function monthlyNatal(c:Chart,index:number,months:DecisionMonths,rhythm:OwnerCycle):string[]{
  const m=months[index];
  const g=GAN.findIndex(v=>v===m.hanja[0]);
  const z=ZHI.findIndex(v=>v===m.hanja[1]);
  const houses:House[]=[
    {place:'연',g:c.yGan,z:c.yZhi},
    {place:'월',g:c.mGan,z:c.mZhi},
    {place:'일',g:c.dGan,z:c.dZhi},
  ];
  if(c.hGan!==null && c.hZhi!==null)houses.push({place:'시',g:c.hGan,z:c.hZhi});
  const branch=branchContact(houses,z,g);
  const stem=stemContact(houses,m,g,index);
  const groups=completedTrios(c,z).map(group=>groupContact(c,group,z,houses));
  const cycle=cycleContact(rhythm,m,z,index);
  const lines:string[]=[];
  const contrast=branch?.kind==='충'&&stem ?
    '윗글자에서는 ‘'+intent[m.star]+'’에 마음이 끌려도 아래에서는 '+subject(area[branch.focus.place])+' 걸릴 수 있습니다.':'';
  const hint=groups.length?'':contrast||branch?.hint||(!cycle&&stem?.hint);
  const clues=[branch?.line,stem?.text,hint].filter(Boolean).join(' ');
  if(clues)lines.push(clues);
  if(groups.length){
    lines.push(...groups.map(group=>group.basis));
    if(cycle)lines.push(cycle);
    lines.push(groups[0].story);
  }else{
    let where=branch?.focus.place??stem?.part.place;
    if(!where){
      const plain=ordinaryMonth(c,houses,m,g);
      where=plain.where;
      lines.push(plain.line);
    }
    if(cycle)lines.push(cycle);
    lines.push(questions[index][where]);
  }
  return lines;
}

// 구체적인 일을 먼저 보여 주고 그 아래에서 월주와 성립 근거를 읽는다.
// 11·12월은 1·2월과 월간이 같아 연초의 선택을 되짚는 제목으로 구분한다.
const subjects:Record<Star,string>={
  비견:'내 이름을 걸고 맡을 일', 겁재:'함께 맡은 일과 내 몫',
  식신:'다시 찾아오는 손님이 기억한 솜씨', 상관:'먼저 제안한 변화의 값',
  편재:'처음 온 손님에게 건넬 답', 정재:'약속한 돈이 들어오기까지',
  편관:'급한 부탁이 내 책임이 될 때', 정관:'합의한 조건을 다시 읽는 때',
  편인:'아무래도 마음에 걸리는 한 가지', 정인:'배워서 다음 사람에게 전할 일',
};
const gathered:Record<typeof GROUPS[number],[string,string]>={
  비겁:['손을 보탠 사람의 몫','손님은 누구를 기억할까요?'],
  식상:['어디까지가 원래 값일까요?','경험으로 줄인 시간의 값'],
  재성:['두 번째 주문에 묶이는 돈','큰 거래처가 한 달을 쉰다면'],
  관성:['내 이름으로 책임지는 마지막 날','여러 곳에 같은 약속을 할 때'],
  인성:['내가 해결한 일의 증거','배운 것을 현장에 옮길 때'],
};
export function monthlySubject(c:Chart,m:Month,index:number) {
  const z=ZHI.findIndex(z=>z===m.hanja[1]);
  const group=completedTrios(c,z)[0];
  if(group)return gathered[GROUPS[(group.el-c.dayMasterEl+5)%5]][Number(group.kind==='방합')];
  if(m.relation==='같은 지지' && m.name[0]===GAN_KO[c.dGan])return m.name+' 일주에 돌아온 '+m.name+'월';
  if(index===10)return '1월에 미뤄 둔 이야기';
  if(index===11)return '다시 만나는 2월의 선택';
  return subjects[m.star];
}
