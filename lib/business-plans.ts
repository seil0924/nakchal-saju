import { timingCheck } from './business-timing';
import 'server-only';
import { type Chart, pil, compute as partnerChart } from './engine';
import { ownerCycle, type OwnerCycle } from './owner-cycle';
import { ownerStory, storyBlock as block } from './owner-story';
import { decisionMonths } from './decision-months';
import { interpretChart, GROUPS } from './saju-interpretation';
import { stemStar } from './ilgan';
import type { Section, Hero } from './report-copy';
import type { DeepKey } from './report-categories';
import { threePillars } from './tycoon';

const roles=['영업과 가격 결정','시제품과 납품','매입과 대금 회수','납기와 검수','사전 조사와 교육'];
const sharedTasks=[
  '둘이 각각 고객에게 단가를 제안해 버리면 싼 쪽이 기준이 됩니다. 최종 가격을 말할 사람과 예외 할인을 검토할 사람을 분리하세요.',
  '둘 다 결과물에 손을 대면 수정 종료 시점이 늦어져요. 한 사람은 만들고 다른 사람은 고객 승인만 받아 보세요.',
  '두 사람이 매출만 좇으면 반품과 미수금은 남습니다. 수주한 사람과 입금을 확인할 사람을 나누세요.',
  '이중 결재가 납기를 늦출 수 있어요. 한 사람은 현장 변경을 승인하고 다른 사람은 그 주의 예외만 모아 검토해 보세요.',
  '각자 자료를 더 가져올수록 결정을 미루기 쉬워요. 한 사람은 근거를 한 장에 담고 다른 사람은 반례를 딱 하나만 찾아 보세요.',
];
const handoffs=[
  '고객의 예산과 결정권자 이름을 확인한 문의 기록','통과 기준을 적은 첫 샘플','매입일과 잔금일이 적힌 현금 흐름표','수정 범위와 기한이 적힌 검수표','원인 두 가지와 확인 방법이 적힌 진단서',
];
const quarters=[
  ['첫 수요 확인','하나만 골라 제안하세요. 문의 수가 아니라 견적을 보낸 수와 유료 주문 수를 따로 세세요.','두 번의 제안에서 같은 이유로 거절되면 비용을 늘리기 전에 고객이나 범위 중 하나만 바꿔 보세요.'],
  ['돈이 남는 조건','완료한 세 건의 직접비와 대표 투입 시간을 적어 보세요. 입금 기준으로 가장 많이 남긴 일을 찾습니다.','재주문이 와도 원가와 대표 시간의 목표 단가가 안 남으면 범위를 줄이거나 재견적하세요.'],
  ['인수인계와 확장','대표가 맡던 작업을 한 번 넘겨 보세요. 질문 횟수와 재작업 시간, 고객이 다시 대표를 찾은 이유를 기록합니다.','넘긴 시간보다 검토에 더 오래 걸리면 채용을 결정하기 전에 작업 지침을 고쳐 보세요.'],
  ['갱신과 회수','거래처별 연장 통지일과 미수금, 구두로 추가한 업무를 한 장에 모으세요.','지급 조건이 확인되지 않은 건은 다음 주문의 자금 계획에서 빼고 다시 계산해 보세요.'],
];

export function businessPlan(key:DeepKey,chart:Chart,rhythm:OwnerCycle,partner:string|null|undefined,today:string) {
  const owner=ownerStory(chart,rhythm);
  const current=rhythm.years[0];
  const chapters:Section[]=[];
  function add(mk:string,t:string,html:string,teaser?:string) {
    chapters.push({mk,t,html,free:!teaser,tier:teaser?'full':'free',teaser});
  }
  const hero:Hero={score:0,big:key==='duo'?'두 사람':key==='annual'?'열두 달':'90일',unit:'',up:true,
    headline:key==='duo'?'같이 일하면 누가 무엇을 맡을까요?':key==='annual'?'이번 절기부터 한 해의 사업 계획':'대표와 동업자가 같이 실행할 계획',
    label:owner.title,sub:owner.story};
  let assignment='';
  if(key!=='annual') {
    if(!partner) throw new Error('동업자의 양력 생년월일이 필요합니다.');
    const [year,month,day]=partner.split('-').map(Number);
    const a=threePillars(chart);
    const b=partnerChart(year,month,day,null);
    const ar=interpretChart(a),br=interpretChart(b);
    if(key==='duo'){
      hero.label='대표 '+pil(a.dGan,a.dZhi)+' · 상대 '+pil(b.dGan,b.dZhi);
      hero.sub='대표의 월지 본기는 '+ar.monthStar+', 상대는 '+br.monthStar+'입니다. '+(ar.monthStar===br.monthStar?'같은 일부터 시작할 때 누가 마무리를 맡을까요?':'같은 주문을 받아도 처음 짚는 조건이 다를 수 있어요.');
    }
    const ai=ar.leaders.includes(ar.monthGroup)?ar.monthGroup:ar.leaders[0];
    const bi=br.leaders.includes(br.monthGroup)?br.monthGroup:br.leaders[0];
    const theirs=ownerCycle({birth:partner},b,today);
    const mine=rhythm.years;
    const mutual=[stemStar(a.dGan,b.dGan),stemStar(b.dGan,a.dGan)];
    const clash=Math.abs(a.dZhi-b.dZhi)===6,join=(a.dZhi+b.dZhi)%12===1;
    const common=ar.leaders.filter(i=>br.leaders.includes(i));
    const info=(r:typeof ar)=>r.leaders.map(i=>GROUPS[i]+' '+r.counts[i]+'자리').join(' · ');
    assignment=ai===bi?sharedTasks[ai]:'대표는 '+roles[ai]+', 동업자는 '+roles[bi]+'부터 맡아 보세요. 대표가 넘길 것은 '+handoffs[ai]+', 동업자가 돌려줄 것은 '+handoffs[bi]+'입니다.';
    add('伴序','각자 가장 먼저 보는 것',block('대표 '+pil(a.dGan,a.dZhi)+' · 상대 '+pil(b.dGan,b.dZhi),
      '대표는 '+info(ar)+', 동업자는 '+info(br)+'가 두드러져요.',
      common.length?'많이 나타나는 계열 중 '+common.map(i=>GROUPS[i]).join('·')+'이 겹칩니다. 두 사람이 동시에 맡고 싶어 하는 일과 모두 미뤄 둔 일을 하나씩 찾아보세요.':'가장 많이 나타나는 계열이 달라요. 같은 주문서를 읽고 가장 먼저 표시한 항목을 대조해 보세요.',
      '두 사람 모두 시주를 제외한 여섯 글자에서 일간을 뺀 다섯 자리를 셌습니다. 대표 개인 풀이는 입력한 생시를 포함할 수 있습니다. 명리로 신뢰도나 동업의 성패를 판단할 수 없습니다.'));
    add('伴役','둘이 일을 넘겨받는 순서',block('동일한 주문을 두고 읽는 두 방향',
      '대표의 일간에서 상대 일간은 '+mutual[0]+', 상대가 본 대표 일간은 '+mutual[1]+'입니다. 월지 본기는 각각 '+ar.monthStar+'·'+br.monthStar+'입니다.',
      assignment,'위 역할은 가장 자주 나타난 계열을 쓰되 동률이면 월지 본기와 겹치는 쪽을 먼저 시험합니다. 겹치지 않으면 표기 순서상 첫 계열을 예시로 썼습니다.')+
      block('두 번째 일주일에는 역할 바꾸기','같은 규모의 주문으로 바꿔 맡고 고객이 다시 전화한 횟수, 작업이 멈춘 시간, 누락된 비용을 비교하세요. 실제 결과를 기준으로 역할을 정하세요.'),'두 사람이 동시에 맡으려는 일과 놓치는 일을 찾습니다.');
    add('伴財','매출보다 먼저 정할 분배 순서',block('대표와 동업자가 다른 장부를 보고 있다면',
      '대표가 먼저 살필 비용은 '+ownerStory(a,rhythm).leak+', 상대는 '+ownerStory(b,theirs).leak+'입니다.',
      '가상 거래 · 입금 600만 원에서 외주비 260만 원과 합의한 작업 보수 160만 원을 빼면 180만 원입니다. 반품 대비 60만 원을 보류하면 당장 나눌 잔액은 120만 원이에요.',
      '반씩이면 각 60만 원, 6대 4라면 72만 원과 48만 원입니다. 매출을 반으로 나누는 것과는 다릅니다. 세금과 공통 고정비는 별도로 반영하세요.')+
      block('입금이 400만 원만 됐다면','외주비와 보수만 반영해도 20만 원이 모자랍니다. “부족한 금액을 누가 먼저 대고, 잔금이 들어오면 어떤 순서로 돌려받을까요?”'),'비용·보수와 배당을 나누고 미수금이 생긴 경우까지 대조합니다.');
    add('伴決','갈등이 생겼을 때의 대화',block('일지로 읽은 일하는 간격',
      clash?'두 일지가 충을 이룹니다. 우선순위가 갈릴 때를 가정해 급한 요청을 일단 멈출 수 있는 기준을 정하세요.':join?'두 일지가 육합을 이룹니다. 서로 맞을 거라고 넘긴 조건이 없는지 각자 합의한 내용을 따로 써서 확인하세요.':a.dZhi===b.dZhi?'두 일지가 같습니다. 익숙한 방식이 같아도 이해관계는 다를 수 있어요. 불편한 조건을 먼저 한 가지씩 말해 보세요.':'두 일지에 육합이나 충이 바로 성립하지 않아요. 매주 같은 시간에 진행 상황을 맞추고 의견 차이를 기록해 보세요.',
      '“계약 범위가 바뀌면 담당자가 추가 비용을 계산하고, 합의 전에는 새 일정을 약속하지 않기로 할까요?”')+
      block('한 사람이 일을 그만둔다면','“남은 주문은 누가 끝내고 연락처와 작업 원본은 어디로 넘길까요? 이미 지출한 돈과 아직 못 받은 돈은 언제 다시 정산할까요?”','논의용 질문입니다. 실제 약정은 거래 조건과 관련 법령을 확인한 뒤 정하세요.'),'의견 차이, 일정 변경, 결별 때 남길 합의 문안입니다.');
    add('伴時','둘이 함께 보는 3년',mine.slice(0,3).map((y,i)=>block(y.year+'년 '+y.name+' · 입춘부터',
      '대표 '+y.star+' · '+y.tip,'동업자 '+theirs.years[i].star+' · '+theirs.years[i].tip,
      y.star===theirs.years[i].star?'같은 주제에 시선이 쏠릴 때 빠지기 쉬운 비용과 기한을 별도 담당자가 검토하세요.':'각자 먼저 확인할 조건을 적고 둘 다 충족해야 하는 항목에만 공동 승인을 붙이세요.')).join(''),'해마다 달라지는 두 사람의 우선순위를 비교합니다.');
  }
  if(key!=='duo'){
    const months=decisionMonths(chart,today);
    add('年序','이번 한 해의 출발점',block(current.year+'년 '+current.name+' · '+current.title,
      owner.timing,owner.month,'이번 분석은 '+months[0].from+'부터 '+months[11].to+'까지입니다. 조회한 절기월부터 세 달씩 나눴습니다. 한국에서 절기가 드는 날부터 계산하며 다음 절기월에 다시 열면 시작일도 한 달 이동합니다.'));
    quarters.forEach(([label,action,stop],i)=>{
      const group=months.slice(i*3,i*3+3);
      const heading=(i+1)+'구간 · '+label;
      const rows=group.map(m=>block(m.from+' ~ '+m.to+' · '+m.term+' '+m.name+'월',
        m.year+'년 '+m.annual+'의 ‘'+m.annualTitle+'’에 이달의 '+m.star+' ‘'+m.title+'’이 겹칩니다. '+(m.relation?'일지와 월지의 관계는 '+m.relation+'입니다.':'일지와 월지에 직접적인 육합·충은 없습니다.'),
        timingCheck(m.annual,m.star),
        '사업운 · '+m.actions.business,'금전운 · '+m.actions.money,'계약운 · '+m.actions.contract,'동업운 · '+m.actions.partner,
        '지지 본기 '+m.branch+' · '+m.check)).join('');
      add('年'+'一二三四'[i],heading,block('이 석 달의 기준',action,stop)+rows,group[0].term+'부터 '+group[2].term+'까지 네 주제의 월별 행동과 중단 기준입니다.');
    });
    add('年策','연말까지 지킬 자금과 약속',block('고정비를 늘리기 전',owner.wealth,'내가 놓치기 쉬운 비용 · '+owner.leak,
      '열두 달 중 수금이 가장 적었던 달의 실입금액에서 월 고정비와 확정 매입비를 빼세요. 부족한 금액을 메우는 데 다음 달 선금이 필요했다면 같은 제안을 받아도 인력과 장비 약정부터 늘리지 마세요.')+
      block('재계약 60일 전부터','60일 전에는 자동 연장과 해지 통지 기한을 먼저 확인하세요. 더 일찍 알려야 하는 계약은 실제 약정이 우선입니다.','30일 전에는 무상으로 추가한 작업을 적어 새 범위를 제안하세요. '+owner.terms,'7일 전에는 변경 금액, 검수 증빙, 첫 입금일을 같은 문서에서 확인하세요.'),'거래 갱신과 고정비 점검을 한 장에 합칩니다.');
  }
  if(key==='strategy'){
    add('策','두 사람이 함께 실행할 90일',block('30일 · 첫 유료 실험',owner.test,assignment,'각자 쓴 시간을 기록하고, 공짜로 넘긴 일까지 포함해 다음 단가를 정하세요.')+
      block('60일 · 회수와 권한',owner.money,owner.trial,'아래 자금 계산표에 실제 예정 금액을 넣고, 입금이 늦어질 때에도 두 사람이 감당할 금액을 정하세요.')+
      block('90일 · 같은 조건으로 다시 할 수 있을까요?',owner.terms,'한 번 더 팔렸는지, 실제 입금 뒤 두 사람의 시간을 뺀 몫이 남았는지, 한 명이 비워도 납품이 되는지 대조하세요. 해결되지 않은 항목이 있다면 다음 한 건은 규모를 유지하고 그 조건만 바꿔 보세요.'),'세 풀이에서 확인한 조건에 맞춘 실행안과 입금 지연 계산표입니다.');
  }
  return {hero,chapters};
}
