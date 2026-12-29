import 'server-only';
import {annualDepth} from './business-annual-depth';
import {interests,name,root} from './business-contacts';
import {stages} from './annual-cases';
import {decisionMonths,type DecisionMonths} from './decision-months';
import type {Chart} from './engine';
import {ILGAN} from './ilgan';
import {josa} from './josa';
import type {OwnerCycle} from './owner-cycle';
import {storyBlock as block} from './owner-story';
import {GROUPS,interpretChart} from './saju-interpretation';
import type {Star} from './siksin';

type Month=DecisionMonths[number];
const topics=['사업운','금전운','계약운','동업운'];
const emphasis:Record<Star,string>={
  비견:'내가 꼭 맡을 일 한 가지를 고를 때입니다',
  겁재:'둘이 번 돈에서 각자 쓴 시간을 먼저 보세요',
  식신:'다음 주문에도 남는 단가를 찾을 때입니다',
  상관:'먼저 제안한 일에 얼마를 받을지 정해 보세요',
  편재:'큰 주문을 앞두고 첫 입금 전까지를 살피세요',
  정재:'늦게 받는 돈부터 제때 들어오게 할 때입니다',
  편관:'급한 일을 받을 때 지켜야 할 약속부터 보세요',
  정관:'일을 끝낸 뒤 대금이 어디에서 멈추는지 살펴보세요',
  편인:'답을 주기 전에 어디까지 알아볼지 정해 보세요',
  정인:'한 번 설명한 일이 반복될 때 기록을 남겨 보세요',
};

// 석 달의 목표는 같아도 첫 실험에 쓸 자료는 원국에서 두드러지는 계열에 맞춘다.
const personalTrials:Record<typeof GROUPS[number],[string,string,string,string]>={
  비겁:[
    '첫 제안은 대표님을 아는 분과 모르는 분에게 같은 조건으로 건네 보세요. 친분이 없어도 다시 묻는 대목에 표시합니다.',
    '대표가 꼭 해야 하는 일과 대신할 사람이 없어 떠맡은 일의 시간을 나눠 보세요. 뒤쪽에 대체 인력 비용을 붙이면 혼자 할 때 가려진 원가가 보입니다.',
    '하루만 대표님에게 확인받지 않고 주문을 마치게 해 보세요. 지체된 주문 가운데 가격 때문인지 납기 때문인지만 먼저 나눠도 넘길 권한이 보입니다.',
    '다음에도 대표가 직접 보장할 조건 한 가지를 남기고 나머지 일을 누가 맡아도 되는지 고객과 확인하세요.'],
  식상:[
    '하나를 더 만들어 보여 주고 싶을 때 한 번만 멈춰 보세요. 지금 보여 준 것만으로 예약하겠다는 답이 있어야 다음 견본에 쓸 비용을 가늠할 수 있어요.',
    '주문서에는 없지만 더 낫게 해 주려고 손을 댄 시간을 따로 빼 보세요. 고객이 요청한 변경과 내가 먼저 보탠 일 중 어느 쪽이 더 길었는지 봅니다.',
    '말로 설명하기 어려운 부분은 완료 직전의 사진 한 장과 손봐야 할 사진 한 장으로 구분해 두세요. 다른 사람이 같은 판단을 내릴 수 있는지 봅니다.',
    '고객이 매번 다시 부탁한 일과 내가 만족하려고 덧붙인 일을 따로 적으세요. 반복해서 요청받은 쪽부터 갱신 견적의 선택 항목으로 옮겨 보세요.'],
  재성:[
    '주문 규모를 묻기 전에 계약금을 언제 보낼 수 있는지 물어보세요. 예상 매출이 큰 곳과 처음 입금할 곳의 이름을 따로 적습니다.',
    '세 건을 매출 순서로 한 번, 내 돈을 먼저 내고 기다린 날수 순서로 한 번 놓아 보세요. 위아래가 크게 바뀐 건부터 지급 조건을 확인합니다.',
    '매입을 맡긴 뒤 결제 당일에 한도를 넘긴 경우만 모아 보세요. 발주를 늘리기 전 미리 알려야 할 금액이 보입니다.',
    '전액을 가장 빨리 준 곳과 주문이 가장 컸던 곳의 다음 조건을 맞춰 보세요. 입금이 빠른 쪽에 먼저 물량을 내줄 여지가 있는지 봅니다.'],
  관성:[
    '고객이 이미 겪어 본 불편 하나를 물어보세요. 같은 문제가 나면 언제까지 어떻게 처리할지 먼저 말한 뒤 주문으로 이어지는지 봅니다.',
    '검수에 통과한 뒤에도 찾아간 횟수를 세어 보세요. 새 주문을 위한 방문과 지난 주문의 보완을 갈라야 원래 한 건에 든 돈이 보입니다.',
    '담당자 혼자 승인해도 되는 사례와 반드시 멈춰야 할 사례를 하나씩 적으세요. 지난번에 생긴 예외 한 건을 이 기준으로 다시 보세요.',
    '아직 끝나지 않은 사후 지원을 달력에 올려 보세요. 다음 계약에서 가장 바쁜 주에 지난 계약의 의무가 겹치면 담당 인원부터 확인합니다.'],
  인성:[
    '설명을 더 해야 팔릴 것 같을 때 손님에게 결정에 필요한 자료 한 가지만 골라 달라고 하세요. 나머지는 이번 제안에서 덜어 보세요.',
    '계약이 된 상담과 답만 듣고 떠난 상담의 시간을 합쳐 보세요. 그 시간을 실제로 주문한 수로 나누면 한 건에 딸려 온 준비 시간이 나옵니다.',
    '누가 읽어도 이해할 기록을 만들기 전에 처음 맡은 사람이 멈춘 곳에만 한 줄 보태세요. 같은 질문이 줄어드는지 확인합니다.',
    '지난 계약 때 건넨 자료를 다시 쓰는 곳이 있는지 물어보세요. 내용 갱신과 새 담당자 교육 중 별도로 맡길 뜻이 있는 일을 찾습니다.'],
};
const yearly:Record<Star,[string,string]>={
  비견:['내 이름으로 맡는 일이 많아지면 무엇부터 넘길까요?','대표를 믿고 온 손님에게 내가 끝까지 책임질 한 가지를 먼저 알려 주세요. 나머지를 믿고 맡길 여지가 생깁니다.'],
  겁재:['같이 일한 뒤 누구의 시간이 계산에서 빠졌나요?','함께 얻은 매출을 나눌 때 공통 비용보다 먼저 보이지 않는 수고가 있습니다. 손님을 소개한 뒤 누가 계속 전화를 받았는지 짚어 보세요.'],
  식신:['지난번과 똑같이 해 달라는 부탁이 들어오면 남는 게 있나요?','익숙한 기술을 반복해서 내놓는 힘을 살펴보는 해입니다. 한 번 잘해 준 일을 다음에도 같은 시간과 비용에 해낼 수 있어야 단골에게도 좋은 조건이 됩니다.'],
  상관:['손님이 좋아한 새 제안에 값을 붙일 수 있을까요?','불편한 점을 먼저 발견하면 내가 자청해 고쳐 주게 됩니다. 다음에는 고치기 전에 어떤 변화가 필요한지, 그만큼 더 내도 좋은지 물어보세요.'],
  편재:['주문이 늘었는데 왜 결제일이 더 걱정될까요?','새로운 거래의 크기에 눈이 가는 해입니다. 먼저 사야 할 물건과 돈이 들어오는 날을 맞춰 보세요. 주문을 두 번에 나누는 조건이 가격 한 번 올리는 것보다 나을 수도 있습니다.'],
  정재:['매달 받기로 한 돈이 언제부터 며칠씩 밀렸나요?','일정한 대가를 제때 거두는 일이 주제입니다. 거래처가 바뀌지 않아도 내부 결재일 한 번 바뀌면 내 월급날과 매입일이 함께 흔들립니다.'],
  편관:['급한 주문을 받으면 누구와 한 약속이 밀릴까요?','빠르게 대응하는 힘과 그 뒤에 쌓이는 책임을 같이 보는 해입니다. 가장 급한 한 건이 다른 고객을 얼마나 기다리게 했는지 살펴보세요.'],
  정관:['일이 끝났다고 누가 확인해 줘야 돈을 받을 수 있나요?','믿고 맡길 수 있는 기준을 세울 때입니다. 단골이 알음알음 봐주던 일도 담당자가 바뀌면 기록 한 장이 거래를 이어 줄 수 있습니다.'],
  편인:['내가 알아본 것 중 손님이 돈을 내고 싶은 답은 무엇인가요?','문제의 속사정을 짚어내는 힘을 살펴보는 해입니다. 손님이 결정을 내리는 데 딱 어디까지의 조사가 필요한지 정해야 상담이 길어져도 지치지 않습니다.'],
  정인:['한 번 가르친 일을 왜 매번 내가 다시 해야 할까요?','겪어 보며 익힌 지식을 남길 때입니다. 가르친 사람에겐 쉬워서 건너뛴 한 단계가 다음 사람에게는 가장 오래 막히는 대목일 수 있어요.'],
};

function longDate(iso:string){
  const [y,m,d]=iso.split('-').map(Number);
  return y+'년 '+m+'월 '+d+'일';
}
const span=(m:Month)=>longDate(m.from)+' ~ '+longDate(m.to).replace(m.from.slice(0,4)+'년 ','');
function before(iso:string,n:number){
  const date=new Date(iso+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()-n);
  return longDate(date.toISOString().slice(0,10));
}

function relationship(m:Month){
  const pair='일지 ‘'+m.dayBranch+'’'+josa(m.dayBranch,'와')+' 월지 ‘'+m.branchName+'’';
  if(m.relation==='육합')return pair+' 사이에 육합이 듭니다. 잘 맞는다고 느낀 사람과 서로 이해한 조건을 한번 맞춰 보세요.';
  if(m.relation==='충')return pair+' 사이에 충이 듭니다. 기존 약속과 새 요청이 부딪힐 때 어느 쪽을 지킬지 정해 두면 도움이 됩니다.';
  if(m.relation==='같은 지지')return '대표의 일지와 이달의 지지가 모두 ‘'+m.dayBranch+'’입니다. 늘 그래 왔다는 이유로 이번에도 넘겨짚은 조건을 찾아보세요.';
  return '';
}
function monthReading(m:Month,i:number,notes:string[]){
  const [scene,...questions]=stages[i].scenes[m.star];
  const year=(Number(m.from.slice(0,4))>m.year?'입춘 전이라 전년의 기운을 봅니다. ':'')+m.year+'년 '+m.annual+' 세운의 주제는 ‘'+m.annualTitle+'’';
  const basis=(m.annual===m.star?year+'입니다. 이달에도 '+m.star+' 흐름이 이어집니다.':
    year+', 이달 '+m.star+'의 주제는 ‘'+m.title+'’입니다.')+' 월지 본기는 '+m.branch+'입니다.';
  return block(span(m)+' · '+m.term+' '+m.name+'월',
    scene,basis,relationship(m),...notes,...questions.map((q,j)=>topics[j]+' · '+q));
}
function recurringMonths(months:DecisionMonths){
  // 12개 연속 월간에는 열 십성이 모두 나타난다. 같은 십성이 두 번이면 둘 다 남긴다.
  const marks=(star:Star)=>months.filter(m=>m.star===star).map(span).join(' / ');
  return block('한 해 중 먼저 표시할 세 가지 일정',
    '거래 확대 · '+marks('편재')+'. 편재가 드는 달에는 물량을 늘려도 첫 대금이 들어오기 전에 재료비를 낼 수 있는지 봅니다.',
    '정산 확인 · '+marks('정재')+'. 정재가 드는 달에는 받기로 한 돈과 실제 입금액의 차이를 맞춰 보세요.',
    '납기 재검토 · '+marks('편관')+'. 편관이 드는 달에는 갑자기 일정을 앞당겨 달라는 요청을 받더라도 이미 한 약속부터 살핍니다.',
    '각 시작일은 절기가 드는 날입니다. 거래나 지급을 그때까지 미룰 필요는 없습니다. 이번 달 사례부터 읽고 실제 일정과 가까운 달도 함께 보세요.');
}

function renewal(end:string){
  return block('가장 적게 받은 달에 견딜 수 있는 금액',
    '지난 열두 달 중 입금이 가장 적은 달을 고르세요. 실입금에서 매입비, 급여와 임차료 등 이미 내기로 한 돈을 한 번씩 빼세요. 아직 거래 이력이 없으면 주문이 적은 경우를 가정해 보세요.',
    '예를 들어 420만 원이 들어와 매입비 170만 원과 고정비 210만 원이 나갔다면 남는 현금은 40만 원입니다. 월 50만 원짜리 장비를 들이면 그달 수입만으로는 10만 원이 부족합니다.',
    '그달 입금 중 90만 원이 다음 달로 밀린다면 장비를 들이기 전에도 50만 원이 모자라고, 들인 뒤에는 100만 원이 모자랍니다. 세금과 빚 상환액까지 더해도 견딜 현금이 있는지 따로 보세요.')+
    block('다시 계약하기 60일 전부터',
      '예시로 이번 풀이의 마지막 날인 '+longDate(end)+'에 갱신한다고 가정합니다. 실제 계약일과 해지 통지 기한이 우선입니다. 연장이 자동이거나 더 일찍 알려야 하는 계약은 지금 확인하세요.',
      '60일 전 · '+before(end,60)+'까지 지난 약속과 달라진 일을 적어 두세요. “그동안 기본 비용에 더 해 드린 작업부터 함께 확인해도 될까요?”',
      '30일 전 · '+before(end,30)+'에는 조정할 범위와 금액을 제안해 보세요. “지금 값으로는 월 한 번 방문하고, 두 번째부터는 별도 비용으로 하는 안을 검토해 주시겠어요?”',
      '7일 전 · '+before(end,7)+'에는 양쪽이 가진 문서의 금액과 확인 기한, 첫 지급일을 맞추세요. “다음번 청구서를 누구에게 언제까지 보내면 될까요?”');
}

export function annualReading(chart:Chart,rhythm:OwnerCycle,today:string,fixed=false){
  const months=decisionMonths(chart,today);
  const first=months[0],last=months[11];
  const reading=interpretChart(chart);
  const lead=reading.leaders.includes(reading.monthGroup)?reading.monthGroup:reading.leaders[0];
  const focus=GROUPS[lead];
  const current=rhythm.years[0];
  const [question,answer]=yearly[first.annual];
  const start=months.find(m=>m.annual!==first.annual);
  const cycle=rhythm.cycle?.blocks[rhythm.cycle.index];
  const timing=cycle?'현재 '+cycle.ganjiKo+' 대운의 '+cycle.star+' 기운은 ‘'+cycle.title+'’에 닿아 있습니다.'+
    (rhythm.cycle.estimated?' 태어난 시각을 몰라 대운 전환 시기는 대략으로 보세요.':''):
    !rhythm.cycle?'성별을 입력하지 않아 개인 대운은 계산하지 않았습니다. 세운과 월운은 그대로 읽을 수 있습니다.':'';
  const label=current.year+'년 '+current.name+' · '+ILGAN[chart.dGan].slug+' 일간';
  const seat=root(chart,chart.dZhi);
  const natal='평소 일터를 보여 주는 '+name(chart.mGan,chart.mZhi)+'월의 중심은 '+reading.monthStar+', 나를 가까이서 받치는 '+name(chart.dGan,chart.dZhi)+' 일주에서 일지의 본기는 '+seat+'입니다. '+
    (seat===reading.monthStar?'두 자리에 함께 들어 있는 ‘'+interests[seat]+'’부터 떠올려 보세요.':
     '현장에서는 ‘'+interests[reading.monthStar]+'’에 신경 쓰다가도 혼자 돌아보면 ‘'+interests[seat]+'’ 쪽에 마음이 더 쓰이는지 살펴보세요.');
  const opening=block(question,answer,natal,
    (current.year<Number(today.slice(0,4))?'아직 입춘 전이라 전년의 기운으로 읽습니다. ':'')+
      current.year+'년('+current.name+')의 천간은 대표님에게 '+first.annual+', 지지의 중심 기운은 '+current.branchStar+'입니다.',
    start?'이 흐름은 '+longDate(start.from)+' 입춘부터 바뀝니다. '+start.annual+' 기운이 들어 ‘'+start.annualTitle+'’에 초점이 맞춰집니다.':'',timing)+
    block(fixed?'처음 풀이한 날이 속한 절기월부터 열두 달':'지금부터 살필 열두 절기월',
      '이번 풀이의 기간은 '+longDate(first.from)+'부터 '+longDate(last.to)+'까지입니다. 한국에서 절기가 드는 날부터 새 달로 봅니다. '+
      (fixed?'처음 풀이한 '+longDate(today)+'을 기준으로 정해 다시 열어도 기간이 같습니다.':'다음 절기월에 열면 시작과 끝이 한 달씩 이동합니다.'),
      '현재 흐름은 '+first.term+'에 시작됐습니다. '+first.star+'의 ‘'+first.title+'’에 주목하세요. '+first.meaning+josa(first.meaning,'을')+' 살펴볼 때입니다. 먼저 확인할 대목은 '+first.check+'입니다.');
  const depth=annualDepth(chart,rhythm,months,today);
  const periods=stages.map(({title,goal,stop},i)=>{
    const group=months.slice(i*3,i*3+3);
    const stem=i===0?'시주를 '+(reading.hourKnown?'포함한':'제외한')+' 원국에서 일간을 뺀 뒤 가장 많이 나타나는 계열은 '+
      reading.leaders.map(n=>GROUPS[n]+' '+reading.counts[n]+'자리').join(' · ')+'입니다. '+
      (reading.leaders.length>1?'이번에는 '+(lead===reading.monthGroup?'태어난 달의 중심과 겹치는 ':'첫 번째 계열인 ')+focus+' 쪽을 예로 들었습니다.':''):'';
    const html=(i===0?recurringMonths(months):'')+block('이 석 달에 해 볼 일',goal,stem,personalTrials[focus][i],depth.trial(group,i),stop)+
      group.map(m=>monthReading(m,i,depth.month(m,i))).join('');
    return {
      title:(i+1)+'구간 · '+title,html,
      teaser:group[0].term+'부터 '+group[2].term+'까지, ‘'+title+'’에 관한 달별 사례와 네 가지 질문을 담았습니다.',
    };
  });
  // 열두 절기월 안에는 정재와 편재가 한 번 이상 온다. 먼저 만나는 주제부터 읽어 준다.
  const collect=months.find(m=>m.star==='정재')!;
  const expand=months.find(m=>m.star==='편재')!;
  const steadyFirst=collect.from<expand.from;
  const paidHeadline=steadyFirst?'단골 거래에서 남는 돈을 살핀 뒤 새 주문의 크기를 정하세요':
    '큰 주문이 먼저 눈에 들어올 때, 첫 입금일을 확인하세요';
  const paidSub=steadyFirst
    ?span(collect)+'은 정재가 드는 달입니다. 단골의 대금에서 매번 더 해 준 일의 비용을 빼 보세요. '+longDate(expand.from)+'부터 편재가 들 때 새 거래에 얼마를 쓸 수 있는지 보입니다.'
    :span(expand)+'은 편재가 드는 달입니다. 재료를 먼저 사야 한다면 '+longDate(collect.from)+'에 시작하는 정재의 달까지 기다리지 않고 일부라도 미리 받을 수 있는지 물어보세요.';
  return {label,opening,periods,closing:depth.close()+renewal(last.to),paidHeadline,paidSub,headline:emphasis[first.annual],
    sub:longDate(first.from)+' ~ '+longDate(last.to)+' · 첫 달의 주제는 ‘'+first.title+'’입니다.'};
}
