import 'server-only';
import {decisionMonths,type DecisionMonths} from './decision-months';
import type {Chart} from './engine';
import {ILGAN} from './ilgan';
import {storyBlock} from './owner-story';
import type {Star} from './siksin';

type DateParts={y:number;m:number;d:number};
type TermMonth=DecisionMonths[number];
type Entry=[title:string,action:string];

// 월별 일정은 한 번에 한 건만 다룬다. 같은 십성이 두 번째 오면 첫 일정의 결과를 다시 본다.
const appointments:Record<Star,[Entry,Entry]>={
  비견:[
    ['고객에게 답할 사람','가격을 전할 사람을 한 명 정해 두세요. 같은 문의에 서로 다른 금액을 보내지 않도록 마지막 견적을 함께 보관합니다.'],
    ['내가 빠진 날의 주문','담당자가 혼자 답하지 못한 문의를 한 건 고르세요. 다음부터 따로 허락받지 않아도 될 범위를 적어 둡니다.']],
  겁재:[
    ['먼저 쓴 돈 정산','함께 일한 사람이 대신 낸 비용부터 맞춰 보세요. 그 돈을 돌려줄 날과 이익을 나눌 날을 따로 정합니다.'],
    ['소개받은 일의 몫','소개받았던 손님이 다시 찾아오면 누가 상담하고 어떤 보수를 받을지 다음 주문 전에 맞춰 두세요.']],
  식신:[
    ['다시 받을 주문','손님이 다시 찾은 품목 하나를 고르세요. 매번 더 해 드린 작업까지 같은 값에 가능한지 확인한 뒤 다음 예약을 받습니다.'],
    ['반복 주문의 준비 시간','지난 주문에서 준비와 마감에 쓴 시간을 합쳐 보세요. 그 시간까지 포함해 하루에 받을 수 있는 양을 다시 잡습니다.']],
  상관:[
    ['새 견적 제안','손님이 자주 빼 달라고 한 항목을 따로 표시하세요. 기본형과 선택형의 차이를 한 장에 담아 제안합니다.'],
    ['변경 사항 확인','바꾸기로 한 사양이 최종 주문서에도 남았는지 대조하세요. 설명이 달라진 한 곳부터 고객의 확인을 받습니다.']],
  편재:[
    ['새 거래의 첫 물량','처음 만난 거래처에는 수량이 적은 경우의 견적도 함께 건네세요. 주문이 줄어도 부담해야 할 매입비를 먼저 확인합니다.'],
    ['추가 주문 검토','첫 납품에서 실제로 돈을 받은 날을 찾으세요. 다음 매입일과 겹치면 한 번에 받을 물량을 다시 협의합니다.']],
  정재:[
    ['입금일 확인','청구서를 보내기 전에 상대의 결재 마감일을 확인하세요. 한 번 밀리면 다음 지급일이 언제인지까지 적어 둡니다.'],
    ['잔금 대조','청구 내역과 통장의 입금액을 맞춰 보세요. 금액이 다른 한 건부터 어느 주문까지 처리됐는지 물어봅니다.']],
  편관:[
    ['급한 주문과 납기','당일 요청을 더 받기 전에 밀리는 약속이 있는지 보세요. 빠른 배송이나 야간 작업이 필요하면 추가 비용부터 알립니다.'],
    ['밀린 일정 정리','납기를 한 번 바꾼 일이 다시 밀리지 않도록 새 날짜를 확인하세요. 비워 둔 시간까지 다른 약속으로 채우지 않는 편이 좋습니다.']],
  정관:[
    ['서명 전 완료 기준','계약서에 최종 확인을 맡을 사람과 답변 기한을 적으세요. 언제부터 잔금을 청구할 수 있는지 두 사람의 답을 맞춥니다.'],
    ['갱신 통지일','계약 만료 전에 언제까지 변경 의사를 전해야 하는지 확인하세요. 통지한 기록과 상대의 회신을 함께 보관합니다.']],
  편인:[
    ['견적 전에 확인할 일','예상 비용이 자주 빗나가는 항목을 하나 고르세요. 현장 사진이나 실제 수량을 확인한 다음 금액을 알립니다.'],
    ['예상과 달랐던 비용','예전 견적과 실제 지출이 달랐던 한 건을 펴 보세요. 다음 견적에서 확인이 필요한 조건을 한 줄 덧붙입니다.']],
  정인:[
    ['업무를 넘길 준비','처음 맡은 사람이 자주 묻는 순서를 한 장에 적으세요. 설명 없이 해 보게 하면 어디서 다시 손이 필요한지 보입니다.'],
    ['남겨 둔 기록 보완','다른 사람이 대신 처리한 주문을 살펴보세요. 매번 대표에게 다시 확인한 한 가지만 안내에 더합니다.']],
};
const headline:Record<Star,string>={
  비견:'지금은 누가 최종 답을 줄지 정할 때예요',
  겁재:'같이 쓴 돈부터 맞춰 볼 때예요',
  식신:'다음 주문에도 같은 값이 괜찮을까요?',
  상관:'견적에서 한 가지를 덜어 보세요',
  편재:'큰 주문이라도 첫 물량부터 따져 보세요',
  정재:'일을 끝낸 날과 돈 받는 날을 맞춰 보세요',
  편관:'급한 일을 하나 더 받으면 무엇이 밀릴까요?',
  정관:'일을 마쳤다는 확인을 누가 해 주나요?',
  편인:'금액을 말하기 전에 확인할 한 가지가 있어요',
  정인:'내가 없어도 이어질 일을 골라 보세요',
};
const beforeTerm:Record<Star,string>={
  비견:'아직 답을 못 받은 문의는 회신을 맡을 사람부터 확인하세요.',
  겁재:'지난번에 함께 낸 돈 중 정산하지 못한 항목을 찾아보세요.',
  식신:'하던 일 중 시간이 가장 오래 걸리는 부분을 따로 적어 보세요.',
  상관:'먼저 제안해 둔 변경 사항에 고객이 동의했는지 확인하세요.',
  편재:'새 문의는 필요한 수량과 납품처부터 물어보세요.',
  정재:'받기로 한 잔금 중 늦어진 한 건을 살펴보세요.',
  편관:'가까운 두 마감이 같은 날에 몰리지 않았는지 보세요.',
  정관:'확인 서류가 빠진 거래부터 챙기세요.',
  편인:'금액이 달라질 만한 조건을 하나만 더 확인해 보세요.',
  정인:'매번 똑같이 답하는 문의를 짧은 안내로 남겨 두세요.',
};

// 세 달 묶음은 1·4·7·10월 고정 분기가 아니다. 각 구간의 첫 절기에 맞춘 짧은 운영 일정이다.
const followThrough:Record<Star,string>={
  비견:'대표를 찾는 문의를 첫 달에 모아 두세요. 한 건을 동료에게 맡겨 본 뒤 마지막 달에 손님이 다시 대표를 찾은 이유를 확인합니다.',
  겁재:'둘이 함께 쓰는 비용 하나를 정하세요. 한 달씩 사용 내역을 남기고 세 번째 달에 지금의 분담 비율을 유지할지 정합니다.',
  식신:'반복 주문을 한 종류만 골라 건마다 걸린 시간을 남겨 보세요. 마지막 달에 가장 오래 걸린 일도 지금 가격으로 가능한지 봅니다.',
  상관:'한 거래처에만 새 견적을 제안하세요. 반응을 받아 한 번 고친 뒤 다른 곳에 소개할지 정합니다.',
  편재:'새 거래처와 첫 납품부터 입금까지 걸린 날을 세어 보세요. 대금을 받은 뒤 다음 주문의 크기를 정하는 데 씁니다.',
  정재:'한 거래처의 청구일과 입금일을 나란히 적어 보세요. 차이가 계속 벌어지면 서류를 보내는 날부터 조정합니다.',
  편관:'가장 바쁜 시간대를 표시해 두세요. 그때만 도움을 받는 경우와 주문 마감을 앞당기는 경우의 비용을 비교합니다.',
  정관:'완료를 두고 말이 달랐던 일을 하나 골라 기준을 바꿔 보세요. 다음 거래에서 다시 확인하는 횟수가 줄었는지 봅니다.',
  편인:'견적이 가장 불확실한 항목의 자료를 모으세요. 다음 두 거래에서도 같은 차이가 나면 기본 비용에 반영할지 정합니다.',
  정인:'반복되는 질문 하나를 안내서에 담으세요. 다음 달에 처음 보는 사람에게 건네고 막힌 부분만 마지막 달에 다듬습니다.',
};

const stamp=(m:TermMonth)=>m.from.slice(0,4)+'년 '+Number(m.from.slice(5,7))+'월';
const termDay=(m:TermMonth)=>Number(m.from.slice(8));

// 양력 매월 중순은 그달 절입 후다. 연간 분석·수첩과 같은 절입일 및 십성을 가져오되,
// 조회일이 1~8일 등 절입 전이면 지금의 흐름과 이달 안에 새로 시작하는 흐름을 구분한다.
export function yearWindow(c:Chart,date:DateParts){
  const today=new Date(Date.UTC(date.y,date.m-1,date.d)).toISOString().slice(0,10);
  const months=decisionMonths(c,today.slice(0,8)+'15');
  const first=months[0],last=months[11];
  const prior=today<first.from?decisionMonths(c,today)[0]:undefined;
  const active=prior??first;
  const hero={
    score:0,big:'12',unit:'개월',label:'이달부터',up:true,
    headline:headline[active.star],
    sub:stamp(first)+' ~ '+stamp(last)+' · '+ILGAN[c.dGan].slug+' 일간의 현재 월운은 '+active.star+'입니다.',
  };
  const seen=new Set<Star>();
  const rows=months.map(m=>{
    const [title,action]=appointments[m.star][seen.has(m.star)?1:0];
    seen.add(m.star);
    const note=m.relation==='충'?'기존 약속과 새 요청이 겹치면 이미 정한 납기부터 지키세요.':
      m.relation==='육합'?'서로 뜻이 잘 맞을 때도 말로 합의한 조건은 한 번 적어 두세요.':'';
    return {month:m,title,action,note};
  });
  const before=prior?'이번 달 '+(termDay(first)-1)+'일까지는 '+prior.name+'월('+prior.star+')이 이어집니다. '+beforeTerm[prior.star]:'';
  return {hero,rows,active,before};
}
type YearWindow=ReturnType<typeof yearWindow>;

// 무료 두 달에 이어지는 열 달에는 십성이 하나씩 온다. 같은 제목을 본문에서 그대로 찾을 수 있게 한다.
export function yearHero(window:YearWindow,paid:boolean){
  if(!paid)return window.hero;
  const picks=window.rows.slice(2).filter(({month})=>['상관','정재','편관'].includes(month.star));
  return {
    ...window.hero,
    headline:picks.map(({month,title},i)=>{
      const sameYear=i>0&&month.from.slice(0,4)===picks[i-1].month.from.slice(0,4);
      return (sameYear?Number(month.from.slice(5,7))+'월':stamp(month))+' '+title;
    }).join(' · '),
    sub:window.hero.sub+' 이달과 다음 달에 이어서 챙길 일정 세 가지를 골랐습니다.',
  };
}

// /business에서도 실제로 적용 중인 월운으로 답한다. 1월과 입춘 전 2월은 두 세운을 구분한다.
export function businessYearAnswer(c:Chart,asOf:string){
  const [y,m,d]=asOf.split('-').map(Number);
  const {rows,active,before}=yearWindow(c,{y,m,d});
  const first=rows[0].month;
  const spring=rows.find(row=>row.month.term==='입춘')?.month;
  const annual=active.year<y&&spring?
    '입춘 전에는 '+active.annual+'의 ‘'+active.annualTitle+'’, 입춘부터 '+spring.annual+'의 ‘'+spring.annualTitle+'’입니다.':
    active.annual+' · '+active.annualTitle;
  const answer=before?
    before+' '+termDay(first)+'일 '+first.term+'부터는 '+first.star+'의 달입니다. '+rows[0].action:
    first.term+'에 시작한 '+first.name+'월의 흐름은 '+first.star+'입니다. '+rows[0].action;
  return {annual,answer};
}

function rowHtml({month:m,title,action,note}:YearWindow['rows'][number]){
  const term=termDay(m)+'일 '+m.term+'부터 '+m.name+'월 · '+m.star+'('+m.title+')';
  const relation=note?' · 일지와 '+m.relation:'';
  return storyBlock(stamp(m)+' · '+title,action,term+relation,note);
}

export function bizYearIntro({rows,before}:YearWindow){
  return (before?'<p>'+before+'</p>':'')+rows.slice(0,2).map(rowHtml).join('')+
    '<p>양력 달력에 월운이 바뀌는 절기를 표시했습니다. 매달 그날 전까지는 앞선 흐름이 이어집니다. 실제 계약일과 지급 기한을 우선하세요.</p>';
}

export function bizYearHtml({rows}:YearWindow){
  const blocks=[0,3,6,9].map(i=>{
    const a=rows[i].month,b=rows[i+2].month;
    return stamp(a)+' ~ '+stamp(b)+' · '+followThrough[a.star];
  });
  return rows.slice(2).map(rowHtml).join('')+
    storyBlock('세 달씩 이어서 볼 일정','각 구간의 첫 절기에서 주제를 골랐습니다. 지금 맡고 있는 거래에 맞춰 읽어 보세요.',...blocks);
}
