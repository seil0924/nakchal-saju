// 이달 사업운은 한국 기준일을 포함한 30일이다. 연간·투찰 택일의 기준과는 별개다.
import 'server-only';
import {todayPillar,type Chart} from './engine';
import {ILGAN,stemStar} from './ilgan';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {storyBlock} from './owner-story';
import {holidayOn} from './holidays-kr';
import {josa} from './josa';

type DateParts = {y:number;m:number;d:number};
type Topic = '계약'|'채용'|'발표'|'영업'|'주의'|'정비';
const topics: Record<Topic,{color:string;label:string;check:string}> = {
  계약: {color:'var(--krds-color-light-success-50)',label:'계약·수주·수금',check:'가격, 완료 기준, 돈 받는 날을 한 장에서 찾을 수 있나요?'},
  채용: {color:'var(--krds-color-light-secondary-70)',label:'채용·투자 검토',check:'사람을 뽑거나 장비를 들여도 그대로 남는 불편은 무엇인가요?'},
  발표: {color:'var(--krds-color-light-warning-50)',label:'발표·미팅',check:'지금 내보낼 수 있는 조건과 내부 승인이 필요한 조건을 나눴나요?'},
  영업: {color:'var(--krds-color-light-information-50)',label:'영업·홍보',check:'처음 듣는 손님도 내가 해 줄 수 있는 일을 한 문장으로 옮길 수 있나요?'},
  주의: {color:'var(--krds-color-light-danger-50)',label:'갈등·지출 주의',check:'급한 부탁을 들어주면서 원래 약속에 차질이 생기면 누가 책임지나요?'},
  정비: {color:'var(--krds-color-light-gray-60)',label:'휴식·재정비',check:'내가 쉬는 하루 동안에도 환불 요청과 입금 확인이 가능한가요?'},
};

// 천간의 음양까지 고려해 같은 날도 일간에 따라 서로 다른 할 일에 연결한다.
const signals: Record<Star,[Topic,string,string]> = {
  비견:['발표','내 기준을 드러내는 날','같은 일을 하는 곳과 가격이 같다면 손님은 왜 내 쪽을 고를까요? 지난 손님이 다시 찾은 이유를 소개 첫 줄에 놓아 보세요.'],
  겁재:['발표','함께 나설 사람을 정하는 날','소개해 준 분이 손님에게 먼저 약속한 것은 없나요? 두 사람이 한자리에서 같은 가격을 말할 수 있게 맞춰 두세요.'],
  식신:['영업','솜씨를 눈앞에 보이는 날','가장 자신 있는 일을 처음부터 끝까지 한 번 보여주세요. 손님이 유독 오래 들여다본 대목이 다음 홍보의 첫 장면입니다.'],
  상관:['영업','익숙한 제안을 바꿔 보는 날','“어디가 마음에 안 드세요?” 대신 “딱 한 가지 덜어낸다면 뭘 빼고 싶으세요?”라고 물어보세요. 가격을 내리기 전 범위를 좁힐 단서가 생깁니다.'],
  편재:['계약','큰 주문의 조건을 가늠하는 날','갑자기 물량이 두 배가 되면 첫 입금 전까지 내 돈이 얼마 들어갈까요? 큰 주문에만 따로 적용할 선금 조건을 적어 보세요.'],
  정재:['계약','받기로 한 돈을 챙기는 날','마지막으로 일을 마친 날과 돈을 받은 날을 세어 보세요. 가장 오래 걸린 한 건의 청구서가 어디서 멈췄는지 물어볼 때입니다.'],
  편관:['주의','급한 부탁에 선을 긋는 날','“오늘 안에 해주세요”라는 말에 바로 대답하기 쉬운 날입니다. 바뀐 납기 때문에 새로 드는 운송료나 야간 비용을 누가 낼지 먼저 물어보세요.'],
  정관:['정비','약속을 제자리에 놓는 날','예전에 말로만 허용한 예외가 지금도 계속되나요? 다음부터 누구에게나 적용할 취소 기한을 예약 안내나 견적에 남겨 보세요.'],
  편인:['채용','경험의 빈틈을 살펴보는 날','맡길 일을 한 번 잘못했을 때 어떻게 복구할지 물어보세요. 장비라면 고장 났을 때 며칠 안에 대신 쓸 것을 받을 수 있는지 확인할 때입니다.'],
  정인:['채용','도움받을 근거를 찾는 날','배우는 동안 옆에서 가르치는 시간도 비용입니다. 새 사람이나 장비가 혼자 제 몫을 하기까지 누가 얼마나 붙어야 할까요?'],
};

const weekdays=['일','월','화','수','목','금','토'];
function day(c:Chart,{y,m,d}:DateParts){
  const {gan,zhi}=todayPillar(y,m,d);
  const star=stemStar(c.dGan,gan);
  const date=new Date(Date.UTC(y,m-1,d));
  const dow=date.getUTCDay();
  const holiday=holidayOn(date.toISOString().slice(0,10))?.name;
  const off=!!holiday||dow===0||dow===6;
  const branch=Math.abs(c.dZhi-zhi)===6?'충':(c.dZhi+zhi)%12===1?'육합':'보통';
  return {y,m,d,dow,holiday,off,star,zhi,topic:signals[star][0],pillar:GAN_KO[gan]+ZHI_KO[zhi],branch};
}
type Day = ReturnType<typeof day>;
const label=(v:Day)=>`${v.m}월 ${v.d}일(${weekdays[v.dow]})`;
const dated=(v:Day)=>label(v)+(v.holiday?' '+v.holiday:'');
export function calendarDays(c:Chart,{y,m,d}:DateParts){
  return Array.from({length:30},(_,i)=>{
    const date=new Date(Date.UTC(y,m-1,d+i));
    return day(c,{y:date.getUTCFullYear(),m:date.getUTCMonth()+1,d:date.getUTCDate()});
  });
}

export function calendarToday(c:Chart,date:DateParts){
  const today=day(c,date);
  return {
    score:0,big:today.topic,unit:'',label:`오늘의 사업운 · ${today.star}`,
    headline:signals[today.star][1],
    sub:`${label(today)} ${today.pillar}일 · ${ILGAN[c.dGan].slug} 일간`,
    up:today.topic!=='주의'&&today.topic!=='정비',
  };
}

function grid(days:Day[]){
  const header=weekdays.map(x=>`<div class="bch">${x}</div>`).join('');
  const pad=(n:number)=>'<div class="bcd mute" aria-hidden="true"></div>'.repeat(n);
  const cells=days.map((v,i)=>{
    const title=topics[v.topic].label;
    const month=v.d===1||!i?`<em class="bcmo">${v.m}월</em>`:'';
    return `<div class="bcd${i?'':' now'}" role="img" aria-label="${dated(v)} ${title}">`+
      `<span class="bcn">${month}${v.d}</span>`+
      `<span class="bcm" style="background:${topics[v.topic].color}" title="${title}"></span>`+
      `<span class="bcn no-print">${v.topic}</span></div>`;
  }).join('');
  return `<div class="bizcal">${header}${pad(days[0].dow)}${cells}${pad(6-days[29].dow)}</div>`;
}

export function calendarOverview(c:Chart,days:Day[]){
  const first=days[0],last=days[29];
  const week=days.slice(0,7).map(v=>`<p><b>${dated(v)} · ${v.topic}</b> ${signals[v.star][1]}</p>`).join('');
  return storyBlock(`${label(first)} · ${first.pillar}일의 ${first.star}`,signals[first.star][2])+
    `<p><b>${first.y}년 ${first.m}월 ${first.d}일 ~ ${last.y!==first.y?last.y+'년 ':''}${last.m}월 ${last.d}일</b></p>`+
    grid(days)+
    `<div class="bizweek"><h3>오늘부터 7일</h3>${week}</div>`+
    `<p>대표님의 ${ILGAN[c.dGan].slug} 일간과 매일 바뀌는 천간의 관계를 업무에 빗댄 달력입니다. ‘주의’나 ‘정비’에도 정해진 마감과 지급일은 지켜 주세요.</p>`;
}

// 연속된 열흘에는 정재·편재가 하루씩 온다. 날짜를 고르는 순서와 본문 근거가 같아야 한다.
export function contractPairs(days:Day[]){
  return [0,10,20].map(start=>{
    const [a,b]=days.slice(start,start+10).filter(v=>v.topic==='계약');
    if(a.off!==b.off){
      return {pick:a.off?b:a,other:a.off?a:b,
        reason:'한쪽이 쉬는 날이라 거래처와 연락하기 쉬운 평일을 먼저 골랐습니다.'};
    }
    if(a.branch==='충'||b.branch==='충'){
      return {pick:a.branch==='충'?b:a,other:a.branch==='충'?a:b,
        reason:'다른 후보에 대표님의 일지와 충이 들어, 그날은 서로 다르게 이해한 조건을 다시 대조하는 날로 남겼습니다.'};
    }
    if(a.branch==='육합'||b.branch==='육합'){
      return {pick:a.branch==='육합'?a:b,other:a.branch==='육합'?b:a,
        reason:'대표님의 일지와 육합이 들어 서로 조건을 맞춰 보는 자리에 어울립니다.'};
    }
    return {pick:a,other:b,reason:'두 날의 조건이 비슷해 답을 기다릴 여유가 있는 이른 날짜를 골랐습니다.'};
  });
}

const steps=[
  {title:'견적을 건넬 때',
   정재:'자주 받는 주문 한 건의 기본값을 제시해 보세요. 단가가 그대로여도 이번에 새로 떠안게 된 일까지 같은 값에 들어가면 남는 몫이 줄어듭니다.',
   편재:'큰 주문이 들어왔을 때의 가격을 따로 내 보세요. 수량을 확정하기 전부터 대량 할인을 적용하면 주문이 줄었을 때 되돌리기 어렵습니다.',
   ask:'“지금 말씀드린 금액은 이 범위까지예요. 추가하실 부분은 따로 견적을 드릴까요?”'},
  {title:'서명을 앞두고',
   정재:'정기적으로 들어올 돈이라면 매번 누가 완료를 확인할지 이름을 받아 두세요. 담당자가 자리를 비워도 청구할 길이 있어야 합니다.',
   편재:'한꺼번에 계약하더라도 첫 물량을 끝낸 시점에 일부를 정산할 수 있는지 살펴보세요. 마지막 한 건 때문에 전액이 묶일 수 있습니다.',
   ask:'“어떤 자료를 누구에게 보내면 완료로 보고 대금 지급 절차가 시작되나요?”'},
  {title:'입금을 확인할 때',
   정재:'청구서의 지급일과 통장에 찍힌 날이 자꾸 어긋난다면 상대의 결재 마감일을 확인해 보세요. 하루 늦게 보낸 서류가 다음 회차로 넘어갈 수 있습니다.',
   편재:'추가 주문이 섞인 거래라면 이번 입금액이 어느 주문까지인지 확인하세요. 먼저 끝낸 일의 돈을 다음 일과 묶어 받기로 했는지 되짚어 보세요.',
   ask:'“이번에 처리되는 금액과 나머지 입금 예정일을 나눠서 알려 주실 수 있을까요?”'},
];

function appointments(days:Day[]){
  return contractPairs(days).map(({pick,other,reason},i)=>{
    const s=steps[i];
    const focus=pick.star==='정재'?s.정재:s.편재;
    const condition=pick.off?'두 후보 모두 쉬는 곳이 많습니다. 이날은 문안을 준비해 두고 거래처 영업일에 연락하세요.':
      pick.branch==='충'?'선택한 평일에는 일지와 충이 듭니다. 금액과 기한을 상대가 적어 보낸 내용과 먼저 대조하세요.':'';
    return storyBlock(`${dated(pick)} · ${s.title}`,
      `${pick.pillar}일의 ${pick.star}. ${focus}`,
      s.ask,
      `${label(pick)}을 고른 이유 · ${reason} 다른 후보는 ${dated(other)} ${other.pillar}일(${other.star})입니다.`,condition);
  }).join('');
}

function branchDates(c:Chart,days:Day[]){
  const self=ZHI_KO[c.dZhi];
  const review=days.filter(v=>v.branch==='충');
  const align=days.filter(v=>v.branch==='육합');
  return storyBlock('조건을 다시 맞춰 볼 날',
    '대표님의 일지 ‘'+self+'’'+josa(self,'와')+' 그날의 지지를 대조했습니다. 아래 날짜에는 약속한 내용을 서로 똑같이 이해했는지 확인해 보세요.',
    '육합 · '+align.map(label).join(' · ')+'. ‘'+ZHI_KO[align[0].zhi]+'’'+josa(ZHI_KO[align[0].zhi],'이')+' 드는 날에는 서로 생각이 잘 맞는 부분부터 확인해 보세요. “지난번처럼”이라고 한 말에 운송과 설치까지 들어가는지 묻기 좋습니다.',
    '충 · '+review.map(label).join(' · ')+'. ‘'+ZHI_KO[review[0].zhi]+'’'+josa(ZHI_KO[review[0].zhi],'이')+' 드는 날에는 같은 약속을 다르게 이해할 여지를 점검하세요. “금요일까지”가 물건을 보내는 날인지 받는 날인지 되묻는 식입니다.');
}

function byTopic(days:Day[]){
  return (Object.keys(topics) as Topic[]).map(topic=>{
    const {label:title,check}=topics[topic];
    const dates=days.filter(v=>v.topic===topic).map(dated).join(' · ');
    return `<p><b>${title}</b><br>${dates}<br>${check}</p>`;
  }).join('');
}

const weeks=[
  {title:'처음 받을 질문',first:'영업',second:'발표',action:'손님에게 설명한 뒤 첫 질문을 적으세요. “얼마예요?”보다 “어디까지 해 주세요?”가 먼저 나오면, 가격표에 포함 범위를 한 줄 더 적을 때입니다.'},
  {title:'무엇까지 약속할까',first:'발표',second:'주의',action:'지난주에 빠뜨린 조건 하나를 거래처에 읽어 주세요. 서로 다른 대답이 나오면 그 항목부터 다시 써야 다음 견적에 그대로 쓸 수 있습니다.'},
  {title:'일이 몰렸을 때',first:'채용',second:'정비',action:'약속한 일이 겹치는 날에 누가 한 건을 대신 맡아 줄 수 있나요? 맡기는 값까지 빼고도 남을 때만 추가 일정을 받으세요.'},
  {title:'다음 거래를 받을 기준',first:'계약',second:'정비',action:'첫 견적과 실제로 쓴 시간을 견줘 보세요. 추가 작업이 반복됐다면 다음에는 기본값에 넣을지 선택 비용으로 받을지 정해 두세요.'},
];

function weeklyPlan(days:Day[]){
  const rows=weeks.map(({title,first,second,action},i)=>{
    const week=days.slice(7*i,7*i+7);
    const target=week.find(v=>v.topic===first&&!v.off)??week.find(v=>v.topic===second&&!v.off)
      ??week.find(v=>v.topic===first||v.topic===second)??week[0];
    const range=`${week[0].m}월 ${week[0].d}일 ~ ${week[6].m}월 ${week[6].d}일`;
    return `<p><b>${i+1}주 · ${range}</b><br>${title}<br>${dated(target)} ${target.star} · ${signals[target.star][1]}<br>${action}</p>`;
  }).join('');
  return rows+`<p><b>마지막 이틀 · ${label(days[28])} ~ ${label(days[29])}</b><br>답을 못 받은 건은 한 번 더 연락할 날을, 입금이 끝난 건은 같은 값에 다시 받을 수 있는 조건을 남기세요.</p>`;
}

export function calendarDetail(c:Chart,days:Day[]){
  const start=days[0],end=days[29];
  return `<p>${start.y}년 ${label(start)}부터 ${start.y===end.y?'':end.y+'년 '}${label(end)}까지, 계약 후보 여섯 날 중 <b>열흘에 하루씩</b> 골랐습니다. 견적, 서명, 수금 중 지금 앞둔 일부터 보세요.</p>`+
    appointments(days)+
    `<p>대표님의 ${ILGAN[c.dGan].slug} 일간에 돈을 뜻하는 재성이 드는 날을 비교했습니다. 정재는 약속한 금액, 편재는 규모가 바뀌는 거래로 읽습니다. 평일을 우선하고, 조건이 같으면 태어난 날의 지지와 충이 드는 날을 피하고 육합이 드는 날을 먼저 골랐습니다.</p>`+
    `<p>세 날짜는 일정을 고를 여지가 있을 때의 제안입니다. 임시공휴일과 거래처 휴무는 따로 확인하고, 이미 잡힌 계약일과 지급일을 우선하세요.</p>`+
    branchDates(c,days)+
    `<h3>4주 동안 한 거래를 따라가면</h3>${weeklyPlan(days)}`+
    `<h3>용도별로 찾는 30일</h3>${byTopic(days)}`;
}
