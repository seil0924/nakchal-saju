import 'server-only';
import {pairDepth} from './business-pair-depth';
import {chartFromBirth, type Chart} from './engine';
import {ILGAN,stemStar} from './ilgan';
import {josa} from './josa';
import {ownerCycle, type OwnerCycle} from './owner-cycle';
import {storyBlock as block} from './owner-story';
import {relatedDateError} from './reading-input';
import {GROUPS,interpretChart,type Interpretation} from './saju-interpretation';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {threePillars} from './tycoon';

// 오행의 개수를 직무 적성 점수로 쓰지 않는다. 같은 문의에서 먼저 살필 조건을 비교한다.
const roles=[
  {look:'누가 답을 줄지',job:'고객과 가격을 협의하는 일',give:'고객 예산과 확답을 줄 사람의 이름',ask:'“다른 분과 이미 얘기해 둔 가격이 있나요?”',
   shared:'두 사람이 따로 가격을 부르면 낮은 쪽이 기준이 됩니다. 대표가 손님에게 최종 금액을 말하고 동업자는 예외 할인을 검토해 보세요.',
   cost:'거래처를 소개한 사람에게 지급할 몫',proof:'소개료를 첫 주문에만 붙이는지 적은 합의 기록'},
  {look:'어디까지 만들어 줄지',job:'견본을 만들고 작업량을 살피는 일',give:'처음 보여 줄 견본과 한 건을 끝내는 데 든 시간',ask:'“어느 부분이 지난번과 꼭 같아야 하나요?”',
   shared:'둘이 손을 더 댈수록 작업이 늦게 끝날 수 있어요. 대표가 첫 결과물을 만들고 동업자는 손님에게 마쳐도 좋다는 답을 받아 보세요.',
   cost:'공짜로 더 해 준 작업 시간',proof:'처음 받은 주문과 끝날 때까지 달라진 작업 목록'},
  {look:'실제로 얼마가 남을지',job:'매입비와 받을 돈을 맞추는 일',give:'먼저 나갈 돈과 잔금이 들어올 날짜',ask:'“주문 수가 줄어도 이미 사 둔 재료비는 정산해 주실 수 있나요?”',
   shared:'둘 다 새 매출을 찾는 동안 아직 못 받은 돈이 남을 수 있어요. 대표가 새 주문의 원가를 계산하고 동업자는 이전 주문의 입금 내역부터 확인해 보세요.',
   cost:'잔금이 들어오기 전에 내 돈으로 치른 매입비',proof:'카드 결제일과 거래처 입금일을 나란히 쓴 장부'},
  {look:'어떤 상태를 완료로 볼지',job:'납기와 완료 기준을 맞추는 일',give:'보완할 수 있는 횟수와 최종 확인 기한',ask:'“최종 확인은 누가 언제 해 주시나요?”',
   shared:'매번 두 사람이 확인해야 끝난다면 고객이 오래 기다립니다. 대표가 평소 범위 안의 변경을 맡고 동업자는 예외 요청만 따로 검토해 보세요.',
   cost:'납기를 맞추기 위해 부른 추가 인력 비용',proof:'고객에게 납기 변경을 요청받은 시점과 추가 작업 기록'},
  {look:'결정하기 전에 무엇을 더 알아볼지',job:'자료를 검토하고 대안을 찾는 일',give:'결정을 바꿀 만한 근거 한 가지와 확인 기한',ask:'“그 결정을 내리려면 어떤 자료가 더 필요하세요?”',
   shared:'두 사람이 모두 사례를 찾으면 결정할 때를 놓칠 수 있어요. 대표가 한 가지 안을 정리하고 동업자는 그 안을 포기할 이유를 한 가지만 찾아보세요.',
   cost:'계약을 따내기 전에 여러 차례 해 준 무료 상담',proof:'상담 시작부터 답을 보낼 때까지 두 사람이 쓴 시간'},
];
const basis=[
  '비겁은 같은 자리에서 일하는 사람들과 주도권을 나누는 힘',
  '식상은 손에 익은 기술과 머릿속 생각을 결과물로 보여 주는 힘',
  '재성은 거래의 크기와 내 몫을 가늠하는 힘',
  '관성은 맡은 일의 범위를 정하고 약속을 지키는 힘',
  '인성은 배운 것을 근거로 삼아 판단하고 다른 사람에게 전하는 힘',
];

const mutual:Record<Star,string>={
  비견:'내 기준을 이해해 줄 동료를 기대하기 쉬워요. 둘이 따로 정한 가격도 같은지 확인할 때입니다.',
  겁재:'같은 손님을 두고 몫을 나눌 때에 주목합니다. 처음 소개한 일과 다음 주문을 맡은 일을 따로 인정할 수 있을까요?',
  식신:'내가 잘하는 일을 꾸준히 이어 줄 사람으로 기대하기 쉬워요. 내가 빠진 날도 같은 품질을 내도록 설명할 수 있는지 보세요.',
  상관:'내 생각을 더 나은 제안으로 바꿔 줄 사람을 떠올립니다. 이미 고객과 합의한 사양까지 바꿔도 되는지 확인해 보세요.',
  편재:'새 거래를 열어 줄 가능성에 먼저 눈이 갑니다. 소개받은 주문이 커질 때 누가 선뜻 비용을 댈지도 살펴보세요.',
  정재:'꾸준한 수입을 같이 지켜 줄 사람을 기대하기 쉬워요. 입금 확인과 독촉까지 한쪽 몫으로 굳어 있지는 않나요?',
  편관:'속도를 높여 주는 주문도 재촉으로 들릴 수 있습니다. 급한 일을 맡길 때 미룰 수 있는 일도 하나 정해 주세요.',
  정관:'합의한 원칙을 지켜 줄 사람을 떠올립니다. 예외를 허용한 이유까지 서로 들을 수 있어야 신뢰가 이어집니다.',
  편인:'다른 사람이 놓친 길을 찾아 줄 사람을 기대하기 쉬워요. 의견을 구할 때는 실제 선택지와 결정 기한을 같이 건네세요.',
  정인:'차근차근 알려 줄 사람으로 기대하기 쉬워요. 한 번 배운 뒤에도 같은 일을 계속 확인받고 있지는 않나요?',
};

// 각자 같은 별이 들 때는 의도적으로 다른 역할을 준다. 하나의 공동 판단으로 마무리한다.
const annualRoles:Record<Star,[string,string]>={
  비견:['대표 이름으로 직접 맡아야 할 고객 한 명을 골라 봅니다.','그 고객이 담당자가 바뀌어도 안심할 조건을 받아 옵니다.'],
  겁재:['둘이 같이 쓰는 장비나 공간의 한 달 비용을 기록합니다.','한쪽이 쉬어도 나갈 공통 비용의 부담 기준을 적습니다.'],
  식신:['자주 들어오는 주문을 한 번에 처리할 수량을 정합니다.','같은 작업을 다시 해 보면서 속도와 품질이 달라지는 지점을 찾습니다.'],
  상관:['고객이 가장 많이 바꿔 달라고 한 항목을 골라 새 안을 만듭니다.','달라진 사양을 손님이 승인했는지 기록으로 남깁니다.'],
  편재:['처음 보는 거래처에서 작은 주문을 한 번 받아 봅니다.','다음 물량을 두 배로 맡을 때 필요한 선금을 계산합니다.'],
  정재:['거래처마다 실제로 돈이 들어온 요일과 날짜를 모읍니다.','반복해서 늦는 한 곳의 청구 마감 시간을 알아봅니다.'],
  편관:['갑자기 납기를 앞당길 때 빠질 기존 일정부터 짚습니다.','주문을 거절하거나 다른 곳에 맡기는 두 경우의 비용을 비교합니다.'],
  정관:['검수가 끝났다고 볼 근거 하나를 고객과 맞춥니다.','확인하는 사람이 바뀌어도 같은 자료로 대금을 청구할 수 있는지 봅니다.'],
  편인:['판단이 틀렸다면 제일 먼저 어긋날 숫자가 무엇인지 정합니다.','같은 판단을 바꿀 만한 반대 사례를 한 건 찾아봅니다.'],
  정인:['새 사람에게 가장 먼저 알려 줄 일을 직접 적어 봅니다.','그 기록만 읽고 일해 본 사람이 어디서 다시 물었는지 남깁니다.'],
};
const milestones=[
  ['한 건만 함께 맡는다면','한 사람이 먼저 약속한 탓에 다른 사람이 무리해야 했던 일이 있었나요? 그 조건을 다음 견적부터 함께 확인하세요.'],
  ['두 배로 바빠진다면','한쪽이 일주일 자리를 비웠다고 가정하세요. 고객에게 약속을 지키려면 누구에게 어떤 권한을 넘겨야 할까요?'],
  ['다시 같은 조건으로 만난다면','지난번과 같은 몫을 택할지 따로 적어 보세요. 다른 답이 나오면 일을 따온 시간과 끝낸 시간 중 어느 쪽 보상이 빠졌는지부터 맞춰 보세요.'],
];

function pick(r:Interpretation){
  return r.leaders.includes(r.monthGroup)?r.monthGroup:r.leaders[0];
}
const counts=(r:Interpretation)=>r.leaders.map(i=>GROUPS[i]+' '+r.counts[i]+'자리').join(' · ');
const name=(c:Chart)=>GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
function direction(me:string,them:string,star:Star){
  return me+' 일간에서 본 '+them+' 일간은 '+star+'입니다. '+mutual[star];
}

function agreement(a:Chart,b:Chart){
  const left=ZHI_KO[a.dZhi],right=ZHI_KO[b.dZhi];
  const pair=left+josa(left,'와')+' '+right;
  if(Math.abs(a.dZhi-b.dZhi)===6)return [
    '일지 '+pair+' · 충',
    '한쪽은 오늘 일을 끝내려고 하고, 다른 쪽은 내일 다시 할 일이 생길까 먼저 살피는 장면을 떠올려 보세요. 충은 결정 속도나 방향이 어긋날 때를 미리 연습할 단서입니다.',
    '“먼저 손님께 오늘 몇 시까지 답드릴지만 알릴게요. 우리 둘이 비용과 납기를 맞추기 전에는 된다, 안 된다 말하지 맙시다.”'];
  if((a.dZhi+b.dZhi)%12===1)return [
    '일지 '+pair+' · 육합',
    '두 사람의 합은 말이 잘 통하는 장면으로 읽어요. 둘 다 “알아서 해”라고 한 다음, 서로 다른 금액을 떠올렸을 가능성까지 살펴보세요.',
    '“이번에는 알아서 하라는 게 얼마까지 괜찮다는 뜻이었죠? 지금 각자 금액을 써 보고 더 작은 쪽을 넘으면 서로 확인할까요?”'];
  if(a.dZhi===b.dZhi)return [
    '같은 일지 · '+left,
    '비슷한 방식이 편하다 보면 둘 다 반대 의견을 늦게 낼 수 있어요. 단골의 부탁이라 곤란한데도 먼저 거절하지 못한 일이 있었는지 돌아보세요.',
    '“이번 일에서 딱 한 가지를 거절할 수 있다면 뭘 뺄 건지 먼저 써 볼까요? 서로 답을 보기 전까지는 그대로 둘게요.”'];
  return ['일지 '+pair+' · 일하는 순서',
    '두 일지 사이에 직접적인 육합이나 충은 없습니다. 같은 변경 요청을 듣고도 먼저 확인할 일이 다른 순간에 주목해 보세요.',
    '“나는 지금 가격을 다시 계산하고 있어요. 그쪽은 납기를 확인하고 있나요? 손님에게는 두 답을 합쳐서 한 번만 전하죠.”'];
}

export function partnership(chart:Chart,rhythm:OwnerCycle,partner:string|null|undefined,today:string){
  if(!partner||relatedDateError(partner)||partner>today)throw new Error('동업자의 양력 생년월일을 확인해 주세요.');
  const a=threePillars(chart),b=chartFromBirth(partner,null);
  const ar=interpretChart(a),br=interpretChart(b);
  const detail=pairDepth(a,b);
  const ai=pick(ar),bi=pick(br),mine=roles[ai],theirs=roles[bi];
  const same=ai===bi;
  const label='대표 '+name(a)+' · 동업자 '+name(b);
  const sub=same?'둘 다 '+mine.look+' 먼저 생각한다면, 한쪽이 미처 보지 못한 조건을 누가 살펴볼까요?':
    '대표는 '+mine.look+', 동업자는 '+theirs.look+' 먼저 짚기 쉬운 조합입니다.';
  const common=ar.leaders.filter(i=>br.leaders.includes(i)).map(i=>GROUPS[i]).join('·');
  const opening=block('같은 주문서를 읽는 두 사람',
    '“지난번 값으로 이번 금요일까지 될까요?” 이런 전화를 한 통 받았다고 해 보세요. 대표라면 이렇게 물을 수 있어요. '+mine.ask,
    same?'동업자도 같은 질문을 떠올렸다면, 둘이서 한 번도 묻지 않은 조건을 찾아보세요.':'동업자가 먼저 꺼낼 법한 질문은 이렇습니다. '+theirs.ask)+
    block(label,'대표는 '+counts(ar)+', 동업자는 '+counts(br)+'가 두드러집니다. '+
      (common?common+josa(common,'이')+' 두 사람에게 공통으로 나타납니다.':'둘이 가장 먼저 살피는 계열에 차이가 있습니다.'),
      '대표는 입력하신 사주의 연주·월주·일주를, 동업자는 양력 생일을 기준으로 봤습니다. 두 사람 모두 시주와 일간을 뺀 다섯 자리의 분포를 비교합니다. 실제 신뢰도나 동업의 성패를 판별할 수는 없습니다.');

  const assignment=same?mine.shared:'대표는 '+mine.job+', 동업자는 '+theirs.job+'부터 맡아 보세요.';
  // 고객에게 단가를 전하는 역할은 영업을 맡은 쪽, 없으면 원가를 계산한 쪽부터 시험한다.
  const priceOwner=ai===0?'대표':bi===0?'동업자':ai===2?'대표':bi===2?'동업자':null;
  const price=same&&ai===0?'할인을 허용한 대신 달라진 물량이나 납기도 함께 써 두세요.':
    priceOwner && !same?priceOwner+'가 견적을 알리고, '+(priceOwner==='대표'?'동업자':'대표')+'가 변경된 범위와 들어갈 비용을 확인한 뒤에만 할인을 제안해 보세요.':
    '처음 상담한 사람이 가격을 전하고 다른 한 사람은 숨은 비용부터 봐 주세요. 할인 폭과 납기가 함께 바뀌면 둘 다 확인한 뒤에만 답하세요.';
  const starA=stemStar(a.dGan,b.dGan),starB=stemStar(b.dGan,a.dGan);
  const jobs=block('금요일 납기와 최종 가격을 누가 답할까요?',assignment,
    (same?basis[ai]:basis[ai]+', '+basis[bi])+'으로 봅니다.',
    same?'둘이 먼저 남길 기록은 ‘'+mine.give+'’입니다.':
      '대표는 ‘'+mine.give+'’, 동업자는 ‘'+theirs.give+'’'+josa(theirs.give,'을')+' 한 장에 적습니다. 손님에게 답하기 전 서로의 한 줄부터 확인해 보세요.',
    price)+
    block('서로에게 기대하는 일',direction('대표의 '+ILGAN[a.dGan].slug,'동업자의 '+ILGAN[b.dGan].slug,starA),
      starA===starB?'반대로 보아도 '+starB+'입니다. 서로 같은 역할을 기대할수록 “그쪽에서 하고 있는 줄 알았다”는 말이 나오기 쉽습니다.':
        direction('동업자의 '+ILGAN[b.dGan].slug,'대표의 '+ILGAN[a.dGan].slug,starB),
      (ar.leaders.length>1||br.leaders.length>1?'가장 많은 계열이 여럿이면 월지 본기와 같은 계열을, 여기에 없으면 앞에 쓴 계열을 예로 들었습니다.':'역할은 각 명식에서 가장 많이 나온 계열에 맞춰 골랐습니다.'))+
    detail.jobs+
    block('일주일 뒤 한 번만 바꿔 보세요',
      '비슷한 규모의 다른 주문을 골라 역할을 바꿔 보세요. 손님이 다시 전화한 횟수, 한 사람이 답을 기다리느라 멈춘 시간, 빼먹은 비용을 두 번에 걸쳐 적습니다.',
      '첫 주문은 한 번에 끝났는데 두 번째에 세 번 더 전화가 왔다면 어디서 말이 달라졌는지 찾아보세요. 견적 내용이 문제였다면 가격 설명만 첫 담당자에게 돌려주면 됩니다.');

  const money=block('돈을 나누기 전에 맞출 두 기록',
    same?'두 사람이 함께 놓치기 쉬운 항목은 ‘'+mine.cost+'’입니다. 한 사람은 실제 지출을 적고 다른 사람은 ‘'+mine.proof+'’부터 찾아 대조해 보세요.':
      '대표는 ‘'+mine.cost+'’, 동업자는 ‘'+theirs.cost+'’부터 살펴보세요. ‘'+mine.proof+'’'+josa(mine.proof,'와')+' ‘'+theirs.proof+'’'+josa(theirs.proof,'을')+' 맞춰 보세요.')+
    block('600만 원을 다 받았다면',
      '예를 들어 입금 600만 원에서 외주비 260만 원과 두 사람이 합의한 작업 보수 총 160만 원을 빼면 180만 원이 남습니다. 반품 대비 60만 원을 보류하면 지금 나눌 돈은 120만 원입니다.',
      '보수를 받은 뒤 남은 몫은 반씩이면 각 60만 원, 6대 4라면 72만 원과 48만 원입니다. 여기서는 세금과 공통 고정비를 계산에 넣지 않았습니다. 실제 분배 전에는 두 비용도 반영하세요.')+
    block('400만 원만 들어왔다면',
      '외주비와 보수로 나갈 420만 원에도 20만 원이 모자랍니다. 두 사람이 동의해 한 명이 20만 원을 먼저 냈다고 가정해 볼게요.',
      '뒤늦게 잔금 200만 원이 입금되면 그 사람에게 20만 원을 돌려주고 60만 원을 반품에 대비해 남깁니다. 둘이 나눌 돈은 처음과 같은 120만 원입니다.',
      '나머지 200만 원을 끝내 받지 못하면 어떨까요? 추가 비용 없이 마쳤고 부족분 20만 원을 반씩 부담하기로 따로 약속했다면, 먼저 낸 사람에게 다른 사람이 10만 원을 돌려줘야 각자 10만 원씩 부담하게 됩니다.',
      '“먼저 낸 돈은 언제까지 얼마를 돌려주고, 끝내 못 받은 돈은 어떻게 나눌까요? 이익을 나누는 비율과 손실을 부담하는 비율을 각각 적어 두죠.”')+detail.money;

  const [title,reading,offer]=agreement(a,b);
  const conflict=block(title,reading,offer)+
    detail.conflict+
    block('고객이 조건을 바꿀 때 남길 말',
      '“금요일까지 하려면 운송료가 추가됩니다. 같은 금액을 원하시면 다음 주 월요일에 마칠 수 있어요. 어느 쪽으로 진행할까요?”',
      '두 일정 모두 가능한 경우의 예시입니다. 한 사람은 바뀐 조건을 보내고, 다른 한 사람은 고객의 회신과 최종 금액을 주문 기록에 남깁니다.')+
    block('한 사람이 그만둘 때도 약속이 남습니다',
      '“마지막 주문까지 누가 마무리할지 오늘 정하죠. 그날까지 들어온 돈부터 정산하고, 못 받은 금액은 따로 적어서 다음 확인 날짜를 잡읍시다.”',
      '“작업 원본을 보관할 사람과 사용 범위도 정할까요? 손님 정보는 보관 근거와 처리 권한을 확인하고, 공용 계정에서 떠나는 사람의 접근 권한을 정리합시다.”',
      '대화를 시작하기 위한 예시입니다. 실제 지분, 손실 부담, 계약 종료와 정보 보관은 두 사람의 계약과 관련 법령을 확인하세요.');

  const peerYears=ownerCycle({birth:partner},b,today).years;
  const years='<p>입춘을 한 해의 시작으로 보고, 같은 해의 천간이 각자 일간에 어떤 십성으로 들어오는지 비교했습니다. 첫해에는 주문 한 건, 다음 해에는 일의 규모, 셋째 해에는 둘의 몫을 놓고 이야기를 나눠 보세요.</p>'+rhythm.years.slice(0,3).map((y,i)=>{
    const peer=peerYears[i];
    const period=i===0&&y.year<Number(today.slice(0,4))?'현재는 입춘 전이어서 전년의 흐름으로 읽습니다. ':'';
    return block(y.year+'년 '+y.name+' · '+milestones[i][0],
      period+'대표의 '+y.star+' · '+annualRoles[y.star][0],
      '동업자의 '+peer.star+' · '+annualRoles[peer.star][1],
      detail.yearLine(y.year,i),
      (y.star===peer.star?'두 분의 세운에 같은 십성이 듭니다. ':'')+milestones[i][1]);
  }).join('');
  const reply=priceOwner && !same ? priceOwner : '처음 전화를 받은 사람';
  const paidHeadline='금요일 납기 요청은 '+reply+josa(reply,'이')+' 먼저 답해 보세요';
  const paidSub=Math.abs(a.dZhi-b.dZhi)===6
    ?'두 사람의 일지가 충을 이룹니다. 당장 약속할 것은 완성일보다 다시 연락할 시각입니다. “오늘 네 시까지 작업 일정과 가격을 확인해 알려드리겠습니다.”'
    :(a.dZhi+b.dZhi)%12===1
    ?'일지에 육합이 드는 두 분은 말이 잘 통할 때 한 가지를 더 확인해 보세요. “이번에도 지난번 가격으로 하자는 게 배송비까지 포함한 금액인가요?”'
    :a.dZhi===b.dZhi
    ?'일지가 같은 두 분이라면 먼저 고개를 끄덕인 쪽을 따라가기 쉽습니다. 각자 가능한 가장 빠른 날짜를 적어 늦은 쪽도 지킬 수 있는지 보세요.'
    :'한 사람은 고객에게 지난번과 달라진 수량을 묻고, 다른 한 사람은 이미 잡힌 일을 확인하세요. “수량을 알려주시면 오늘 안에 가능한 일정을 드릴게요.”';
  return {label,sub,opening,assignment,jobs,money,conflict,years,paidHeadline,paidSub};
}
