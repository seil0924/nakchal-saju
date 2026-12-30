import 'server-only';
import type {Chart} from './engine';
import type {OwnerCycle} from './owner-cycle';
import type {OwnerStage} from './owner-stage';
import {decisionMonths,type DecisionMonths} from './decision-months';
import {yearGanji} from './saeun-ilgan';
import {HIDDEN_STEMS} from './saju-interpretation';
import {ILGAN,stemStar} from './ilgan';
import {ZHI} from './manse-core';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {josa} from './josa';

type Month=DecisionMonths[number];
type Year=Pick<OwnerCycle['years'][number],'year'|'name'|'star'|'branchStar'>;
type Reading={
  meaning:string;
  nature:string;
  opening:string;
  starting:string;
  voice:string;
  past:string;
  current:string;
  sign:string;
  deeper:string;
  title:string;
  newDeal:string;
  renewal:string;
};

// 같은 십성이라도 타고난 방식, 한 해의 분위기, 한 달의 신호를 구분해 읽는다.
const reading:Record<Star,Reading>={
  비견:{
    meaning:'내 판단대로 결정하는 힘',
    nature:'“사장님을 믿고 맡길게요”라는 말을 들으면 처음부터 끝까지 내 손으로 책임지고 싶은 마음이 커집니다.',
    opening:'서로 하자고 해 놓고도 답이 없으면 애가 타지요. 마지막 결정까지 상대가 혼자 내릴 수 있는 일인지가 첫 단서입니다.',
    starting:'첫 계약을 기다리다 보면 내가 한 번 더 나서야 하나 싶지요. 지금은 상대가 혼자 결정할 수 있는 일인지부터 보세요.',
    voice:'그건 제가 결정할 수 있습니다.',
    past:'다른 사람을 거칠 때는 더디던 일이 직접 만나서 이야기하니 금방 가닥이 잡힌 적이 있었나요?',
    current:'서로 자기 기준을 지키고 싶어지는 기운이에요. 새 거래처와는 누구의 방식을 따를지, 기존 거래처와는 예전처럼 대표님이 직접 맡을지를 두고 말이 길어질 수 있습니다.',
    sign:'“사장님이 직접 하시나요?”라는 말에 이어 상대도 누가 결정을 내릴지 알려 주는지 보세요.',
    deeper:'“제가 결정합니다”라고 한 분이 금액이나 시작일 가운데 하나를 직접 정할 때입니다. 비견은 두 사람이 각자 결정할 몫을 갖고 마주 앉는 모습이에요.',
    title:'직접 만나자는 연락, 어디까지 가야 계약에 가까워진 걸까요?',
    newDeal:'대표님이 직접 만나 조건을 정할 때 마음이 통하기 쉬워요.',
    renewal:'처음에 직접 해 준 일 가운데 어디까지 계속 맡을지가 관건입니다.',
  },
  겁재:{
    meaning:'한 기회를 두고 서로 돕고 겨루는 힘',
    nature:'내 몫을 정할 때 거래를 함께 만든 사람의 사정까지 살피기 쉬워요.',
    opening:'어제는 된다던 분이 오늘은 다시 의논하겠다고 하면 속이 타지요. 아직 한 번도 얼굴을 못 본 사람이 결정에 관여하고 있을 수 있어요.',
    starting:'소개까지 받았는데 소식이 없으면 먼저 묻기도 어렵지요. 소개한 분과 실제로 맡길 분이 같은 뜻인지가 첫 단서예요.',
    voice:'같이할 분들과 한 번 더 얘기해 볼게요.',
    past:'지인을 통해 누군가를 만났다가 내 몫을 정하는 대목에서 마음이 불편해진 적이 있나요?',
    current:'한자리에 여럿의 뜻이 모이는 기운이에요. 새 거래처에서는 다른 제안과 비교가 길어지고, 기존 거래처와는 누가 어느 몫을 가져갈지 정하는 데 시간이 들 수 있어요.',
    sign:'소개해 준 분이 빠진 자리에서도 실제로 일을 맡길 사람이 같은 조건을 말하는지 보세요.',
    deeper:'견적을 받은 분이 “그대로 진행하죠”라고 해도 비용을 부담할 분이 빠져 있을 수 있어요. 겁재는 한 기회에 여러 사람이 모이는 기운입니다. 누가 비용을 얼마나 맡을지 정해졌는지도 살펴보세요.',
    title:'여럿이 얘기한 일, 누구의 말이 달라지면 계약에 가까워질까요?',
    newDeal:'소개한 분이 자리를 비워도 손님과 뜻이 통하는지가 중요해요.',
    renewal:'일감을 처음 이어 준 분과 줄곧 맡아 온 분의 몫을 다시 살펴보세요.',
  },
  식신:{
    meaning:'익숙한 솜씨를 꾸준히 내는 힘',
    nature:'한 번 손을 대면 끝을 잘 맺고 싶어 해요. 작은 부탁도 완성해서 보여 주는 쪽이 마음 편할 수 있습니다.',
    opening:'잘했다고 칭찬까지 들으면 다음 일을 기대하게 되지요. 문제는 한 번으로 충분한 일인지, 다음에도 꼭 필요한 일인지에 있어요.',
    starting:'시험 삼아 해 드린 일을 칭찬만 하고 돌아가면 내 솜씨가 모자랐나 싶지요. 처음엔 그분에게 같은 일이 또 필요한지가 더 중요할 수 있어요.',
    voice:'지난번처럼 한 번 더 해 주실 수 있나요?',
    past:'처음 만난 분의 칭찬보다 “그때처럼 다시 부탁할게요”라는 한마디가 더 반가웠던 적이 있나요?',
    current:'손에 익을 만큼 거듭해야 믿음이 생기는 기운입니다. 새 거래처는 한 번 더 해 보자고 하고, 기존 거래처는 하던 일이니 말로도 충분하다고 여길 수 있어요.',
    sign:'한 번만 시험해 보자는 말 뒤에 다음 물량이나 다시 필요한 날짜가 따라오는지 보세요.',
    deeper:'손님이 먼저 한 번 더 부탁하면서 값을 묻는다면 한 걸음 가까워진 셈이에요. 식신의 꾸준함은 만드는 사람의 솜씨와 그 솜씨를 거듭 찾는 손님 양쪽에서 보입니다.',
    title:'시험 삼아 맡긴 한 건이 꾸준한 계약이 될지 어떻게 알까요?',
    newDeal:'처음 맡긴 작은 일도 한결같이 마치는 솜씨가 눈에 띌 수 있어요.',
    renewal:'손님이 따로 부탁하지 않아도 늘 해 온 일이 신뢰를 얻는 실마리예요.',
  },
  상관:{
    meaning:'익숙한 방식을 고쳐 제안하는 힘',
    nature:'시키는 대로만 하기에는 더 나은 수가 먼저 보입니다. 손님이 처음 부탁한 일보다 대표님이 먼저 제안한 일에 품을 더 들이기 쉬워요.',
    opening:'제안은 좋다는데 결정이 늦으면 힘이 빠지지요. 좋은 방법을 듣고 싶은 마음과 하던 방식을 바꿀 마음이 서로 다를 수 있어요.',
    starting:'더 나은 수를 찾아 보여 줄 때마다 결정이 더뎌지면 힘이 빠지지요. 선택할 길이 많아져 처음 온 손님이 고르기 어려울 수도 있어요.',
    voice:'지금 하던 걸 다르게 해 볼 수 있을까요?',
    past:'다들 어렵다고 하던 일에 다른 방법을 내놨다가 예상보다 반응이 커진 적이 있었나요?',
    current:'새로운 방식을 꺼내는 기운이에요. 새 거래처는 다른 방법도 더 보고 싶어 하고, 기존 거래처는 지금껏 해 오던 약속이 달라질까 망설일 수 있습니다.',
    sign:'“다른 방법도 있나요?” 하던 분이 “그렇게 바꾸면 언제부터 되나요?”라고 묻는지 들어 보세요.',
    deeper:'“그럼 이번 주문부터 새 방식으로 해 볼까요?” 하고 무엇부터 바꿀지 짚는다면 마음이 꽤 움직인 셈이에요. 상관은 불편을 알아채고 익숙한 것을 바꾸는 힘입니다.',
    title:'바꿀 방법을 묻는 사람, 정말 계약할 마음도 생긴 걸까요?',
    newDeal:'오래 불편을 겪어 온 분이라면 새 제안에 귀를 기울이기 쉬워요.',
    renewal:'바꾸고 싶은 점을 말하기 전에 상대가 계속 지키고 싶은 것부터 들어 보세요.',
  },
  편재:{
    meaning:'낯선 곳에서 기회를 발견하는 감각',
    nature:'한 사람의 부탁에서 그 옆에 있는 다른 일감까지 보는 눈이 있어요. 가능성이 커 보이면 이야기도 자연히 넓어집니다.',
    opening:'큰 거래가 될 것 같을수록 답을 기다리기 힘들지요. 상대가 말한 전체 예산 중 지금 당장 쓸 돈이 정해져 있는지가 관건입니다.',
    starting:'큰 주문이 될 수 있다는 말에 기대가 앞설수록 기다림도 길게 느껴지지요. 처음에는 상대가 당장 맡길 수 있는 일의 크기를 보세요.',
    voice:'다른 곳 일까지 같이 맡길 수 있을까요?',
    past:'뜻밖의 소개를 받거나 생각지도 않던 곳에서 먼저 연락이 와서 마음이 들뜬 적이 있나요?',
    current:'여러 갈래로 인연이 뻗는 기운입니다. 새 거래처와는 앞으로 할 일까지 이야기가 커지고, 기존 거래처와는 어디까지 더 맡길지 정하느라 눈앞의 한 건이 늦어질 수 있어요.',
    sign:'전체 규모만 이야기하던 상대가 이번에 쓸 금액과 첫 주문을 따로 짚는지 보세요.',
    deeper:'“금액은 맞는데 아직 결정이 안 났어요”라는 답이 오면, 견적을 다시 쓰기 전에 언제 누가 최종 결정을 하는지 물어보세요. 편재는 여러 곳을 오가는 돈입니다. 예산이 잡힌 날과 그 돈을 쓸 권한이 생기는 날 사이에 계약이 멈추기도 해요.',
    title:'견적까지 보냈는데 왜 계약이 멈춰 있을까요?',
    newDeal:'낯선 분야에서 온 소개도 눈여겨볼 만해요.',
    renewal:'하던 일에 다른 곳의 일까지 보탤 때 처음 약속한 값이 그대로 맞을지 봅니다.',
  },
  정재:{
    meaning:'약속한 대가를 차근차근 거두는 힘',
    nature:'얼마에 하느냐만큼 언제 끝내고 언제 받을지가 보여야 마음 놓고 일을 맡는 편으로 읽어요.',
    opening:'가격을 더 낮춰야 하나 싶을 때도 있지요. 금액에는 고개를 끄덕였는데 돈을 쓸 날짜를 못 정하고 있는지도 볼 만합니다.',
    starting:'첫 손님이 값을 듣고 망설이면 내가 비싸게 불렀나 싶지요. 지금 당장 얼마를 내야 할지 몰라서 망설일 수도 있습니다.',
    voice:'이번에 얼마를 내고 나머지는 언제 드리면 될까요?',
    past:'큰 제안보다 날짜와 받을 금액이 분명한 작은 일이 유독 든든하게 느껴진 적이 있나요?',
    current:'쓸 돈과 받을 돈의 때를 꼼꼼히 따지는 기운이에요. 새 거래처는 첫 비용을, 기존 거래처는 매번 내던 금액이 달라지는 것을 부담스러워할 수 있습니다.',
    sign:'얼마냐고 묻던 분이 먼저 계약금과 잔금을 언제 나눠 낼 수 있는지 말하는지 보세요.',
    deeper:'입금일이 나와도 그 날짜를 지키려면 누구의 확인이 필요한지 남아 있어요. 정재는 약속한 돈이 언제 움직일지를 보여 주지만, 약속을 공식으로 만드는 힘은 정관에서 따로 봅니다.',
    title:'돈을 낼 날짜까지 나왔다면 서명도 가까워진 걸까요?',
    newDeal:'처음 얼마를 내야 하는지가 상대의 마음을 가를 수 있어요.',
    renewal:'매달 오가던 금액만큼이나 서로 지켜 온 입금일에 무게가 실립니다.',
  },
  편관:{
    meaning:'부담이 큰 일을 맡아 풀어내는 힘',
    nature:'급한 일일수록 어떻게든 방법을 찾아 주고 싶어집니다. 상대가 미처 생각하지 못한 책임까지 먼저 걱정하기 쉬워요.',
    opening:'급하다고 해서 무리해 맞춰 줬는데 답이 없으면 더 속이 타지요. 일이 급한 분과 그 책임을 질 분이 같은지부터 봅니다.',
    starting:'급하다고 해서 서둘러 준비했는데 결정이 늦어지면 힘이 빠지지요. 일이 급한 분과 그 책임을 질 분이 같은지부터 봅니다.',
    voice:'차질이 생기면 어디까지 책임져 주실 수 있나요?',
    past:'빨리 해 달라는 부탁 앞에서 해낼 수 있다는 마음과 내가 다 떠안게 될까 하는 걱정이 같이 들었나요?',
    current:'감당해야 할 책임이 먼저 보이는 기운입니다. 새 거래처와는 만일의 손해를 누가 안을지, 기존 거래처와는 예전보다 짧아진 기한을 지킬 수 있을지가 걸릴 수 있어요.',
    sign:'빨리 해 달라던 상대가 자기가 준비할 것과 넘겨줄 날짜도 함께 정하는지 보세요.',
    deeper:'상대가 “그날까지 저희가 먼저 준비할게요”라고 자기 몫을 맡아 줄 때입니다. 편관의 무게는 일이 어렵다는 데서도 오지만, 내가 바꿀 수 없는 사정까지 책임져야 할 때 유독 커집니다.',
    title:'급한 부탁을 받아도 내게 무리가 오지 않을 때는 언제일까요?',
    newDeal:'일정이 틀어질 때의 책임을 함께 지는 분에게 마음이 놓이기 쉬워요.',
    renewal:'한 번 들어준 급한 부탁이 매번 지킬 약속으로 굳어 가는지가 관건입니다.',
  },
  정관:{
    meaning:'말로 오간 뜻을 공식적인 약속으로 맺는 힘',
    nature:'작은 약속 하나를 어겨도 신용을 잃을까 마음을 쓰는 편이에요. 말이 오갔다면 상대도 같은 책임을 느낄 거라 기대하기 쉽습니다.',
    opening:'서로 좋다고 해 놓고 도장 앞에서만 멈추면 답답하지요. 상대가 기꺼이 해 준 약속도 정식으로 허락받기까지는 시간이 걸릴 수 있어요.',
    starting:'“같이 해 봅시다”라는 한마디가 참 반갑지요. 첫 계약은 그 말을 한 분이 정식으로 일을 맡길 권한도 갖고 있는지가 중요합니다.',
    voice:'계약서는 어느 분 앞으로 준비하면 될까요?',
    past:'몇 번씩 찾아가도 답이 없던 일이 누구에게 결정권이 있는지 알게 되자 의외로 수월해진 적이 있었나요?',
    current:'약속에 이름과 책임이 따르는 기운이에요. 새 거래처는 승인을 받는 순서에서, 기존 거래처는 예전 구두 약속을 다시 문서로 옮기는 데서 시간이 더 걸릴 수 있습니다.',
    sign:'“윗분께 여쭤보겠다”던 말이 누구에게 언제 결재를 올리겠다는 말로 바뀌는지 보세요.',
    deeper:'결재가 난 뒤에도 처음 들은 금액과 일의 범위가 그대로일 때 한 걸음 가까워져요. 정관은 처음 만난 분이 자리를 비워도 지켜질 만큼 여러 사람이 인정한 약속입니다.',
    title:'결재를 올리겠다는 말, 언제쯤 내 계약으로 봐도 될까요?',
    newDeal:'누구의 확인을 받아야 정식으로 일을 맡길 수 있는지 살펴보세요.',
    renewal:'그동안 말로만 지킨 약속을 문서로 남길 길이 보일 수 있습니다.',
  },
  편인:{
    meaning:'남들이 지나친 문제를 짚어내는 눈',
    nature:'다른 곳에서 답을 못 찾은 사람이 물으러 오면 원인을 알아낼 때까지 마음이 쓰이기 쉬워요.',
    opening:'한 번만 더 봐 달라기에 애써 답해 줬는데 정작 계약 소식은 없으면 허탈하지요. 상대는 궁금증이 풀리자 급한 마음도 함께 가라앉았을 수 있어요.',
    starting:'물어보는 분은 많은데 첫 계약 소식이 없으면 힘이 빠지지요. 상대가 듣고 싶었던 건 당장 손을 쓰지 않아도 괜찮다는 한마디였을 수 있어요.',
    voice:'사장님이 보시기엔 어디가 문제예요?',
    past:'어려운 문제를 풀어 주고도 막상 일을 맡아 달라는 말은 없어서 허탈했던 적이 있나요?',
    current:'답을 찾고 한 번 더 살피는 기운이에요. 새 거래처는 대표님의 판단을 더 들어 보고 싶고, 기존 거래처는 믿고 물어보는 것만으로 급한 문제가 풀릴 수 있어요.',
    sign:'“왜 이런 거예요?” 하던 분이 “그럼 사장님이 어디까지 맡아 주실래요?”라고 묻는지 보세요.',
    deeper:'“고치면 얼마나 들까요?”에서 “이번 주에 와 주실 수 있나요?”로 바뀌는 순간입니다. 편인은 속사정을 파고드는 기운이에요. 원인을 아는 것만으로 안심한 사람과 뒷일도 맡기려는 사람이 여기서 갈립니다.',
    title:'내게 해법을 물은 사람이 일까지 맡길지는 어디서 보일까요?',
    newDeal:'복잡한 사정을 알아봐 달라는 부탁으로 인연이 닿기 쉬워요.',
    renewal:'이미 풀어 준 문제가 되풀이되지 않도록 미리 짚어 주는 일에 실마리가 있어요.',
  },
  정인:{
    meaning:'쌓아 온 경험을 믿고 인정해 주는 인연',
    nature:'한 번 믿어 준 사람과의 인연을 소중히 여겨요. 소개받은 일에는 소개한 분의 체면도 세워 드리고 싶은 마음까지 더해집니다.',
    opening:'소개까지 잘 받았는데 소식이 없으면 소개한 분께 묻기도 어렵지요. 대표님 솜씨를 믿는 분도 이번 일이 예전 사례와 얼마나 비슷한지 궁금할 수 있어요.',
    starting:'첫 손님을 소개받고 일이 더디면 소개한 분 얼굴부터 떠오르지요. 그분이 전한 기대와 손님이 실제로 맡기고 싶은 일이 다를 수 있어요.',
    voice:'전에 비슷한 일을 맡으셨다고 들었어요.',
    past:'오래전에 같이 일한 사람이 다시 찾아오거나 내 이름을 먼저 소개해 줘서 마음이 든든했던 적이 있나요?',
    current:'그동안 쌓은 경험을 인정받는 기운이에요. 새 거래처는 들은 평판을 직접 확인하고 싶고, 기존 거래처는 지난 조건이 그대로일 거라 여겨 새 약속을 미룰 수 있습니다.',
    sign:'경력을 묻던 상대가 이번 일을 맡을 사람의 이름과 시작 가능한 날까지 묻는지 보세요.',
    deeper:'“지난번과 달리 저희는 이런 점이 걱정돼요”라며 자기 사정을 꺼낼 때예요. 정인은 좋은 평판을 통해 신뢰를 건네받는 기운입니다. 그 믿음 위에서 이번 일만의 이야기가 시작됐는지 들어 보세요.',
    title:'소개로 시작한 일이 정식 계약으로 바뀌는 때는 어떻게 읽을까요?',
    newDeal:'누가 어떤 경험을 믿고 대표님을 소개했는지가 단서예요.',
    renewal:'함께 일한 사람이 들려주는 한마디가 또 한 번 일을 맡길 힘이 될 수 있어요.',
  },
};

const topic=(s:string)=>s+josa(s,'은');
const subject=(s:string)=>s+josa(s,'이');
const object=(s:string)=>s+josa(s,'을');
const dayName=(iso:string)=>{
  const [y,m,d]=iso.split('-').map(Number);
  return y+'년 '+m+'월 '+d+'일';
};
const date=(m:Month)=>dayName(m.from)+' '+m.term;
const phrase=(m:Month)=>date(m)+'에 시작하는 '+m.name+'월';
const label=(y:Year)=>y.year+'년('+y.name+')';

// 지지의 십성은 해당 지지 본기의 음양을 따른다. 원국·세운·월운 모두 같은 지장간 표를 쓴다.
function mainStar(c:Chart,zhi:number) {
  const hidden=HIDDEN_STEMS[zhi];
  return stemStar(c.dGan,hidden[hidden.length-1]);
}

function yearOf(c:Chart,rhythm:OwnerCycle,year:number):Year {
  const known=rhythm.years.find(y=>y.year===year);
  if(known)return known;
  const {g,z,ko}=yearGanji(year);
  return {year,name:ko,star:stemStar(c.dGan,g),branchStar:mainStar(c,z)};
}

const hiddenMeaning:Record<Star,string>={
  비견:'마지막에 대표님이 직접 고르고 싶은 조건이 무엇인지',
  겁재:'다른 사람이 끼어들면서 새로 나눠야 할 몫이 생겼는지',
  식신:'한 번 해 본 일을 다시 맡기려는 마음이 있는지',
  상관:'기존 방식을 어디까지 바꾸자고 하는지',
  편재:'새로 나온 제안에 실제로 쓸 돈이 마련돼 있는지',
  정재:'정해진 금액을 지키려는 마음이 얼마나 큰지',
  편관:'뜻밖의 일이 생기면 누가 책임져야 하는지',
  정관:'두 사람이 나눈 말을 정식으로 인정할 사람이 누구인지',
  편인:'상대에게 아직 풀리지 않은 의문이 무엇인지',
  정인:'어떤 경험을 믿고 대표님을 다시 찾는지',
};

export function contractNature(star:Star) {
  return reading[star].nature;
}

function character(c:Chart) {
  const day=GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
  const stem=ILGAN[c.dGan].slug;
  const month=ZHI_KO[c.mZhi];
  const star=mainStar(c,c.mZhi);
  const scope=c.hGan===null?'태어난 시각은 빼고 봤어요. ':'';
  return `${scope}${day} 일주인 대표님의 중심은 ${stem}입니다. 태어난 달의 지지 ${month}(${ZHI[c.mZhi]})에서 ${object(star)} 읽어요. ${reading[star].nature}`;
}

function annualReading(previous:Year,present:Year,bridge:boolean,starting:boolean) {
  const when=bridge
    ? `${present.year}년 입춘 전까지는 ${previous.name}년의 ${subject(previous.star)} 이어져요. 입춘 뒤 ${present.name}년의 `
    : '올해 '+label(present)+'의 ';
  return when+topic(present.star)+' '+(starting?firstChoice[present.star]:reading[present.star].current);
}

// 창업을 준비하는 분에게는 소개받은 첫 손님과 일하기 전부터 알던 지인을 비교한다.
const firstChoice:Record<Star,string>={
  비견:'각자 제 방식대로 결정하려는 기운입니다. 처음 만난 분은 어디까지 직접 해 주는지 보고 싶고, 원래 알던 분은 예전처럼 부탁해도 될 거라 여길 수 있어요.',
  겁재:'기회와 몫을 나누는 기운이에요. 새 손님과는 소개해 준 분을 거치느라, 아는 분과는 서로 얼마를 받으면 좋을지 말을 못 꺼내서 늦어질 수 있어요.',
  식신:'되풀이할수록 믿음을 주는 솜씨예요. 새 손님은 한 번 더 보고 싶어 하고, 아는 분은 매번 해 주던 일이라 새로 맡겨야 한다는 생각을 못 할 수 있어요.',
  상관:'새 방법을 내놓는 힘이에요. 처음 온 손님은 다른 방법도 더 듣고 싶어 하고 예전부터 알던 분에겐 늘 해 주던 방식이 더 편할 수 있어요.',
  편재:'여러 곳에서 기회를 찾는 기운입니다. 새 인연은 앞으로 할 일까지 크게 이야기하고, 아는 분은 당장 일을 맡기기보다 누구를 더 소개할지부터 떠올릴 수 있어요.',
  정재:'쓸 돈의 때와 액수를 따지는 기운이에요. 새 손님은 처음 낼 돈을, 아는 분은 그동안 부탁하던 일에 값을 치르는 것을 망설일 수 있습니다.',
  편관:'책임이 무겁게 느껴지는 기운입니다. 처음 온 분은 잘못될 경우가 걱정이고, 아는 분은 대표님께 괜한 짐을 얹을까 말이 더딜 수 있어요.',
  정관:'말로 오간 일을 공식적으로 맡기는 기운이에요. 새 인연은 결정할 사람을 한 번 더 거치고, 아는 분은 친분을 넘어 계약서를 쓰기까지 망설일 수 있어요.',
  편인:'의문을 하나씩 풀어 가는 기운입니다. 새 손님은 결정을 앞두고 다른 의견까지 들어 보고 싶어 하고, 아는 분은 궁금한 점만 묻고 돌아갈 수 있어요.',
  정인:'경험을 믿어 주는 인연을 뜻해요. 새 손님은 전해 들은 평판을 직접 보고 싶고, 아는 분은 응원한다는 말만으로도 힘을 보탰다고 여길 수 있어요.',
};

// 다음 절입이 같은 해의 흐름을 이어 가는지, 새해 첫 달을 여는지 구별한다.
function clueOf(cue:Month) {
  const change=cue.term==='입춘'?yearGanji(cue.year).ko+'년 첫 달인 ':'';
  return `${date(cue)}부터 ${change}${cue.name}월이 시작돼요. 이때 ‘${cue.name[0]}’${josa(cue.name[0],'은')} 대표님에게 ${cue.star}입니다. ${reading[cue.star].sign}`;
}

function deeperSign(c:Chart,current:Month,cue:Month) {
  const day=GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
  const month=GAN_KO[c.mGan]+ZHI_KO[c.mZhi];
  let echo:string;
  if(cue.relation==='충'){
    echo=`일지 ‘${cue.dayBranch}’${josa(cue.dayBranch,'과')} ${cue.name}월의 ‘${cue.branchName}’${josa(cue.branchName,'은')} 서로 마주 보는 충입니다. 말없이 넘긴 차이를 꺼내 전과 다른 약속을 맺을 수도 있어요.`;
  }else if(cue.relation==='같은 지지'){
    echo=cue.name===day
      ? `태어난 날과 ${cue.term}에 시작하는 달의 두 글자가 모두 ${day}입니다. 평소 익숙했던 방식이 되풀이되는지 살펴볼 때예요.`
      : `일지 ‘${cue.dayBranch}’${josa(cue.dayBranch,'이')} ${cue.name}월에 돌아와요. 전에 망설였던 조건이 다시 나온다면 그때 미처 묻지 못한 말을 떠올려 보세요.`;
  }else if(cue.name[0]===GAN_KO[c.mGan]){
    echo=`${cue.name}월의 ‘${cue.name[0]}’${josa(cue.name[0],'은')} 대표님이 태어난 ${month}월의 첫 글자이기도 해요. 평소 일하는 방식이 한층 선명해지는 때로 봅니다.`;
  }else{
    echo=`지금은 ${current.name}월이라 ${subject(current.star)} 보이고, ${cue.term}부터는 ${cue.name}월의 ${subject(cue.star)} 들어옵니다.`;
  }
  return reading[cue.star].deeper+' '+echo;
}

// 견적 뒤 침묵과 재계약 보류는 같은 대답이 아니다. 월지의 본기로 대표님이
// 평소 잘하는 일을 짚고, 첫 손님을 기다린다면 재계약을 전제로 삼지 않는다.
const exchange:Record<Star,Record<OwnerStage,string>>={
  비견:{
    running:'견적을 보낸 뒤 조용하면 “제가 직접 설명드릴 분이 더 계실까요?”라고 물어보세요. 재계약을 미룬다면 “지난번에 제가 직접 챙긴 것 중 이번에도 꼭 필요한 게 뭔가요?”라고 여쭤보세요. 새 일에서는 결정할 사람을, 익숙한 일에서는 대표님의 몫을 찾는 겁니다.',
    starting:'첫 손님에게는 “제가 직접 해야 마음이 놓이는 부분이 어디인가요?”라고 물어보세요. 다음 주문에서도 그 한 가지를 꼭 짚어 찾는다면 대표님 이름을 걸고 맡을 일이 보이기 시작한 거예요.',
  },
  겁재:{
    running:'직접 보낸 견적에 답이 없으면 “금액을 다시 볼까요, 아니면 내부에서 더 의논하실 일이 남았을까요?”라고 물어보세요. 소개받은 일이라면 실제로 쓰실 분도 한 번 만나 보세요. 재계약이 더디면 “이번엔 같이 맡는 분이 바뀌나요?”부터 짚어 보세요. 누가 어떤 일을 맡느냐에 따라 같은 가격도 다르게 들립니다.',
    starting:'첫 손님이 지인 소개로 왔다면 “어떤 일까지 해 드린다고 들으셨어요?” 하고 기대를 맞춰 보세요. 다음 주문은 소개한 분을 거치지 않고도 같은 값에 두 사람이 뜻을 모을 수 있는지가 중요해요.',
  },
  식신:{
    running:'견적 뒤에 소식이 없으면 “우선 한 번 맡기실 분량만 따로 적어 드릴까요?” 하고 문턱을 낮춰 보세요. 재계약을 미루는 단골에게는 “요즘은 한 달에 몇 번이 편하세요?”가 더 어울려요. 꾸준히 필요해도 찾는 간격은 달라질 수 있거든요.',
    starting:'첫 손님에게는 “이번 한 번에 어느 정도 필요하세요?”라고 물어보세요. 다음 주문은 처음과 똑같이 해 달라는 부탁에서도, “저번 양이면 보름은 쓰겠어요” 하는 말에서도 실마리를 얻을 수 있어요.',
  },
  상관:{
    running:'견적을 보낸 뒤 답이 없다면 “처음 부탁하신 일만 따로 견적을 드릴까요?”라고 물어보세요. 재계약을 미루는 분께는 “지난번 방식 중 그대로 두고 싶은 건 뭔가요?”가 먼저예요. 아무리 좋은 제안도 손님에겐 결정할 일이 하나 더 생긴 셈이니까요.',
    starting:'첫 손님에게는 “지금 하시는 일 중 딱 한 가지를 바꾼다면 뭘 고르시겠어요?” 하고 물어보세요. 다음 주문에선 새 제안을 꺼내기 전에 “지난번에 바꾼 것 중 뭐가 가장 편하셨어요?”라고 여쭤보세요. 그 답이 대표님의 솜씨에 값을 매긴 대목입니다.',
  },
  편재:{
    running:'견적을 보내고 소식이 없으면 “여러 곳 중 이번에 먼저 시작할 곳이 정해졌나요?” 하고 물어보세요. 재계약이 더디다면 “늘 하던 분량은 먼저 정하고 늘어나는 양은 따로 볼까요?”라고 나눠 보세요. 커질 일을 기다리다 지금 필요한 일까지 묶여 있을 수 있어요.',
    starting:'첫 손님이 여러 곳 일을 함께 이야기하면 “어디부터 시작할까요?” 하고 한 곳을 골라 보세요. 다음 주문을 살필 때는 한꺼번에 더 맡기겠다는 말보다 다른 곳 담당자가 직접 연락해 오는지가 더 반가운 신호예요.',
  },
  정재:{
    running:'견적 뒤에 연락이 없으면 “처음 내실 금액과 마지막에 내실 금액을 나눠 적어 드릴까요?”라고 물어보세요. 재계약이 늦어지면 “예전처럼 매달 말일이 편하신가요?”부터 여쭤보세요. 값을 낮추기 전에 돈을 쓸 때부터 맞춰 보는 거예요.',
    starting:'첫 손님이 “다 합치면 얼마예요?”라고 물으면 처음 내실 값에 무엇이 포함되는지 짚어 주세요. 다음 주문을 염두에 둔 분은 “다시 할 때도 처음 준비비가 드나요?”처럼 두 번째부터의 값을 따로 묻기도 합니다.',
  },
  편관:{
    running:'급히 달라던 견적에 답이 없으면 “그날까지 꼭 끝나야 하는 일이 어디까지인가요?”라고 확인해 보세요. 재계약을 미룬다면 “지난번 급한 건을 이번에는 미리 알 수 있을까요?”가 먼저예요. 기한이 촉박할수록 서로 감당할 몫이 보이는 게 중요합니다.',
    starting:'첫 손님이 서둘러 달라고 하면 “이날까지 자료를 주시면 여기까지 마칠 수 있어요”라고 양쪽 일정을 붙여 보세요. 다음 주문에서는 그때 급하게 해 준 일을 매번 같은 속도로 할 수 있는지부터 헤아려 보세요.',
  },
  정관:{
    running:'견적을 보내고 답이 없으면 “결재에 필요한 서류가 더 있을까요?”라고 물어보세요. 재계약이 늦어지면 “이번에도 지난번과 같은 분이 확인해 주시나요?”라고 여쭤보세요. 담당자가 바뀌었다면 그동안 말로 통하던 조건부터 다시 짚을 때예요.',
    starting:'첫 손님에게 “어느 분이 확인해 주시면 시작할까요?”라고 물어보세요. 다음 주문을 생각한다면 첫 거래를 마칠 때 “이번처럼 확인받으면 될까요?”라고 여쭤보세요. 한 번의 합의를 두 번 쓸 수 있는 약속으로 만드는 겁니다.',
  },
  편인:{
    running:'견적 뒤에 답이 없으면 설명을 더 보내기 전에 “아직 마음에 걸리는 게 한 가지 있다면 뭘까요?”라고 물어보세요. 재계약을 미룬다면 “지난번에 손본 곳은 그 뒤로 괜찮으셨어요?”가 먼저예요. 이미 풀린 문제와 계속 돌볼 일을 가려내는 질문입니다.',
    starting:'첫 손님에게는 “원인을 알면 직접 해 보실 건가요, 수습도 맡기실 건가요?”라고 물어보세요. 다음 주문의 실마리는 같은 일이 생길 때마다 부르겠다는 말보다 “미리 막으려면 언제 다시 보면 될까요?”라는 물음에 있어요.',
  },
  정인:{
    running:'견적을 보낸 뒤 연락이 없으면 “비슷한 일을 마친 사례를 하나 보내 드릴까요?” 하고 물어보세요. 재계약을 미루는 분께는 “지난번에 맡기고 나서 어떤 점이 가장 편하셨어요?”가 어울립니다. 믿을 만한 증거를 찾는 곳과 이미 겪은 곳은 다르니까요.',
    starting:'첫 손님에게는 “어떤 얘기를 듣고 저를 찾으셨어요?” 하고 물어보세요. 다음 주문을 이야기할 때는 “직접 맡겨 보니 들으신 것과 어떤 점이 달랐나요?”가 좋아요. 남에게 들은 평판이 직접 겪은 신뢰로 바뀌었는지 알 수 있습니다.',
  },
};

function compare(previous:Year,present:Year,bridge:boolean) {
  const from=reading[previous.star].voice;
  const to=reading[present.star].voice;
  const turn=bridge?'입춘이 지나면':'입춘부터는';
  const cause=present.star===present.branchStar
    ? `${present.name}년의 위아래에 ${subject(present.star)} 겹치니 ${hiddenMeaning[present.star]} 유심히 볼 때예요.`
    : `${present.name}년의 ‘${present.name[1]}’에선 ${object(present.branchStar)} 읽어요. ${hiddenMeaning[present.branchStar]} 함께 살펴보세요.`;
  return `두 해의 차이를 손님의 말로 옮겨 볼게요. ${label(previous)}의 ${topic(previous.star)} “${from}”에 가깝습니다. ${present.year}년 ${turn} ${subject(present.star)} 들어와 “${to}” 쪽으로 기울어요. ${cause}`;
}

function innerPace(c:Chart,rhythm:OwnerCycle,active:Year) {
  const cycle=rhythm.cycle;
  const now=cycle&&!cycle.finished&&!cycle.estimated&&cycle.index>=0?cycle.blocks[cycle.index]:undefined;
  const inner=now?.star??mainStar(c,c.dZhi);
  const source=now
    ? `${now.from.y}년 ${now.from.m}월 무렵 시작한 ${now.ganjiKo} 대운의 ‘${now.ganjiKo[0]}’에서 ${object(inner)} 읽습니다.`
    : `대표님이 태어난 날의 아래 글자 ‘${ZHI_KO[c.dZhi]}’에서는 ${object(inner)} 중심으로 봅니다.`;
  const overlap=active.star===inner
    ? `${active.name}년에도 ${subject(inner)} 보이니 ${subject(reading[inner].meaning)} 한층 두드러져요.`
    : `${reading[inner].meaning}에 ${active.name}년의 ${subject(active.star)} 더해집니다.`;
  return source+' '+overlap+' '+innerLine[inner];
}

const innerLine:Record<Star,string>={
  비견:'내가 한 번 더 나서면 마무리될 것 같아, 상대가 결정해야 할 몫까지 내 일처럼 무겁게 느낄 수 있어요.',
  겁재:'한 사람에게 잘해 주려던 일이 다른 사람에게도 같은 몫을 약속하는 일처럼 느껴질 수 있습니다.',
  식신:'손님에게 좋은 결과부터 보여 주고 싶어 서명 전에 벌써 일을 반쯤 해 준 듯한 마음이 들 수 있어요.',
  상관:'아쉬운 곳이 보이면 손을 더 대고 싶어집니다. 대표님이 보기엔 한결 나아진 일이 상대에게는 다시 결정해야 할 일일 수 있어요.',
  편재:'한 곳에서 답을 기다리면서도 다른 곳의 부름이 들리기 쉬워요. 먼저 크게 이야기한 곳과 먼저 움직인 곳을 나눠 보세요.',
  정재:'날짜가 어긋날 때 마음이 쓰이는 건 받을 돈을 믿고 다음 계획을 세웠기 때문일 수 있어요.',
  편관:'조건이 벅찬 일도 내게 맡겨 준 뜻을 생각하면 먼저 거절하기 어렵습니다. 책임질 수 있는 만큼을 말할 때도 그 마음은 달라지지 않아요.',
  정관:'대표님에게는 한 번 한 말이 벌써 약속처럼 무겁습니다. 그만큼 상대가 가볍게 일정을 바꿀 때 마음이 상하기 쉬워요.',
  편인:'한 번 더 생각하면 좋은 답을 찾을 것 같아 기다리는 동안에도 계속 혼자 일을 하고 있을 수 있어요.',
  정인:'신뢰를 지키고 싶은 마음이 클수록 “정말 하실 건가요?”라는 한마디가 유독 어렵게 느껴질 수 있어요.',
};

// 지지의 본기가 같아도 체결과 수금에서 확인할 장면은 다르다.
const underneath:Record<Star,[string,string]>={
  비견:['둘 다 결정권을 놓지 않으려다 늦어지는지','값을 직접 정한 분이 지급일까지 결정할 수 있는지'],
  겁재:['소개한 사람과 서명할 사람의 기대가 같은지','여럿이 나눠 낼 때 누구 몫이 먼저 들어오는지'],
  식신:['시험 삼아 한 번 맡겨 본 일을 계속할 뜻이 있는지','반복해서 하는 일도 매번 대가를 받을 수 있는지'],
  상관:['방식을 바꾸자는 말에 상대도 동의했는지','처음과 다르게 해 준 일까지 값에 들어갔는지'],
  편재:['말이 커진 만큼 실제로 시작할 일이 정해졌는지','새 거래에 돈이 묶여 이미 받을 돈을 놓치지 않았는지'],
  정재:['금액에 합의한 뒤에도 지급 시기를 두고 망설이는지','약속한 날과 실제 입금일이 일치하는지'],
  편관:['혹시 일이 틀어질까 양쪽 모두 걱정하는지','급히 도와준 일의 대금이 뒤로 밀리는지'],
  정관:['양쪽 모두 같은 말에 같은 책임을 느끼는지','누구의 확인을 받아야 대금이 나오는지'],
  편인:['결정을 미루게 하는 마지막 의문이 무엇인지','추가 점검을 이유로 결제가 미뤄지는지'],
  정인:['이미 보여 준 실적이면 충분한지','일을 마쳤다고 인정받을 증빙이 갖춰졌는지'],
};

function monthLink(m:Month,signing:boolean) {
  const a=m.dayBranch,b=m.branchName;
  const pair='일지 ‘'+a+'’'+josa(a,'과')+' 이달의 지지 ‘'+b+'’'+josa(b,'은');
  // 월간이 정관·정재라면 일간과 음양이 반대다. 일지와 같은 지지나 충은 여기서는 나오지 않는다.
  if(m.relation==='육합')return pair+' 짝을 이루는 육합이에요. '+(signing
    ? '따로 이야기하던 사람이 한자리에 모여 같은 조건을 말하기 시작하는지가 단서입니다.'
    : '일을 맡긴 분과 돈을 보내는 분이 같은 금액에 같은 날을 말하는지 눈여겨보세요.');
  const question=underneath[m.branch][signing?0:1];
  return m.star===m.branch
    ? `아래 글자에서도 ${subject(m.star)} 거듭 보이니, ${question}가 중요합니다.`
    : `아래 글자 ‘${b}’에 ${subject(m.branch)} 있어 ${question} 살펴볼 만해요.`;
}

// 해당 월간이 원국에 드러났는지, 지장간에 있는지부터 짚는다.
// 시각을 모르면 시주를 건너뛰고 특정 십성이 ‘없다’고 단정하지 않는다.
function inChart(c:Chart,m:Month){
  const places=['태어난 해','태어난 달','태어난 날','태어난 시각'];
  const letter=m.name[0];
  const name='‘'+letter+'’'+josa(letter,'은');
  const shown=[c.yGan,c.mGan,c.dGan,c.hGan].findIndex(g=>g!==null&&GAN_KO[g]===letter);
  if(shown>=0)return places[shown]+'의 윗글자와 같은 '+name;
  for(const [i,z] of [c.yZhi,c.mZhi,c.dZhi,c.hZhi].entries()){
    if(z!==null&&HIDDEN_STEMS[z].some(g=>GAN_KO[g]===letter)){
      return places[i]+'의 지지 '+ZHI_KO[z]+'('+ZHI[z]+') 속에 든 '+name;
    }
  }
  return '대표님에게 '+name;
}

function marker(c:Chart,m:Month,starting:boolean) {
  const signing=m.star==='정관';
  const origin=inChart(c,m);
  const start=signing
    ? `서명을 앞뒀다면 ${phrase(m)}을 눈여겨보세요. ${origin} 말로 오간 뜻을 문서에 담는 정관입니다.`
    : `수금은 ${date(m)}부터 이어지는 ${m.name}월을 짚어 볼게요. ${origin} 약속한 대가를 거두는 정재예요.`;
  const scene=starting?(signing?' 첫 계약에서는 어디까지 맡으면 끝인지 짚어 보세요.':' 첫 주문에서는 먼저 받을 금액까지 물어보세요.'):'';
  return start+' '+monthLink(m,signing)+scene;
}

function sequence(current:Month,signedFirst:boolean,starting:boolean) {
  const note='실제 일정은 거래처와 약속한 날짜가 우선이에요.';
  if(current.star==='정관'){
    return `${date(current)}에 시작한 ${current.name}월에는 이미 서명을 살피는 정관이 들어와 있어요. 지금 말로 정한 조건을 문서로 옮길 수 있는지 보세요. 앞으로는 수금의 정재를 거쳐 다시 정관이 옵니다. ${note}`;
  }
  if(current.star==='정재'){
    return `${date(current)}에 시작한 ${current.name}월에는 이미 수금을 살피는 정재가 들어와 있어요. 지금 정할 수 있는 금액과 날짜부터 짚어 보세요. 다음에는 서명의 정관을 거쳐 다시 정재가 옵니다. ${note}`;
  }
  const order=signedFirst
    ? '다가오는 달의 윗글자를 따라가면 서명을 살피는 정관이 먼저, 수금을 살피는 정재가 뒤에 와요. 마음으로는 일이 다 된 것 같아도 돈을 쓸 수 있을 때까지의 기다림은 별개입니다.'
    : '다가오는 달의 윗글자에는 수금을 살피는 정재가 먼저, 서명을 살피는 정관이 뒤에 와요. '+(starting?'처음에 얼마를 받아야 시작할 수 있을지 서로 뜻을 맞추는 일이 우선으로 읽혀요.':'새 계약을 기다리는 사이 예전 거래의 정산이 먼저 눈에 들어오는 흐름으로 읽을 수 있어요.');
  return order+' '+note;
}

function nextOutlook(c:Chart,year:Year,months:DecisionMonths,starting:boolean) {
  // 연초엔 내년 입춘이 열두 달 밖에 있어, 같은 달력 캐시에서 올해 12월 뒤 첫 입춘을 찾는다.
  const first=months.find(m=>m.year===year.year&&m.term==='입춘')
    ??decisionMonths(c,(year.year-1)+'-12-01').find(m=>m.term==='입춘')!;
  const start=first.from;
  const renewal=starting?'다음 주문이나 재계약':'재계약';
  const newDeal=reading[year.star].newDeal;
  const again=reading[year.branchStar].renewal;
  const when=`내년 ${dayName(start)} 입춘부터는 ${year.name}년이에요.`;
  if(year.star===year.branchStar){
    return `${when} 두 글자에 모두 ${subject(year.star)} 보여요. 새 거래에서는 ${newDeal} ${renewal}에서는 ${again}`;
  }
  return `${when} 윗글자 ‘${year.name[0]}’의 ${object(year.star)} 새 거래에 비춰 볼게요. ${newDeal} ${renewal}에서는 ‘${year.name[1]}’의 ${object(year.branchStar)} 함께 봅니다. ${again}`;
}

export function contractStory(c:Chart,rhythm:OwnerCycle,today:string,stage?:OwnerStage) {
  const months=decisionMonths(c,today);
  const [current,cue]=months;
  // ‘작년·올해·내년’은 독자가 쓰는 양력 연도. 입춘 전에는 직전 연운이 계속 작용한다.
  const calendar=Number(today.slice(0,4));
  const previous=yearOf(c,rhythm,calendar-1);
  const present=yearOf(c,rhythm,calendar);
  const next=yearOf(c,rhythm,calendar+1);
  const bridge=current.year!==calendar;
  const active=bridge?previous:present;
  const starting=stage==='starting';
  const theme=reading[active.star];
  const opening=starting?theme.starting:theme.opening;
  const past=`지난해 ${label(previous)}에는 ${subject(previous.star)} 들어왔어요. ${reading[previous.star].past}`;
  const now=annualReading(previous,present,bridge,starting);
  const clue=clueOf(cue);
  // 다음 절입부터 열한 달이면 월간 열 글자가 모두 한 번 이상 보인다.
  // 각 십성을 처음 만나는 달을 골라서 체결이 수금보다 먼저라는 가정을 피한다.
  const forward=months.slice(1);
  const sign=forward.find(m=>m.star==='정관')!;
  const cash=forward.find(m=>m.star==='정재')!;
  const signedFirst=sign.from<cash.from;
  const paid=[
    deeperSign(c,current,cue),
    exchange[mainStar(c,c.mZhi)][starting?'starting':'running'],
    compare(previous,present,bridge),
    innerPace(c,rhythm,active),
    sequence(current,signedFirst,starting),
    marker(c,signedFirst?sign:cash,starting),
    marker(c,signedFirst?cash:sign,starting),
    nextOutlook(c,next,months,starting),
  ];
  return {opening,basis:character(c),past,now,clue,paidTitle:reading[cue.star].title,paid};
}
