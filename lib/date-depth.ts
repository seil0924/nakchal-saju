import 'server-only';
import type {ReportInput} from './report';
import {todayPillar,ZHI,type Chart} from './engine';
import {GAN_KO,ZHI_KO} from './siksin';
import {ILGAN,stemStar} from './ilgan';
import {josa} from './josa';
import {HIDDEN_STEMS} from './saju-interpretation';
import {storyBlock as block} from './owner-story';
import {completedTrios} from './newyear-trios';
import {rankCands,type BigyoRow} from './bigyo';
import {BIGYO_LABEL,isPurpose,parseCands} from './bigyo-input';
import {BID_CONDITIONS} from './reading-input';
import {calendarDays,contractPairs} from './business-window';
import {yearWindow} from './business-year-calendar';
import {bidScene,candidateScene,deal,work} from './date-scenes';

type Day=ReturnType<typeof calendarDays>[number];
type Action='business'|'money'|'contract'|'partner';
type Parts={y:number;m:number;d:number};
const parts=(iso:string):Parts=>{
  const [y,m,d]=iso.split('-').map(Number);
  return {y,m,d};
};
const isoOf=({y,m,d}:Parts)=>new Date(Date.UTC(y,m-1,d)).toISOString().slice(0,10);
const label=({y,m,d}:Parts)=>y+'년 '+m+'월 '+d+'일';
const pillar=(g:number,z:number)=>GAN_KO[g]+ZHI_KO[z];
const core=(z:number)=>HIDDEN_STEMS[z].at(-1)!;
const hour=(s:string)=>ZHI_KO[ZHI.findIndex(z=>z===s[0])]+'시('+s.slice(3)+'시)';
const asTopic=(t:string)=>t+josa(t,'은');
const withWord=(t:string)=>t+josa(t,'과');
const natal=(c:Chart)=>{
  const month=stemStar(c.dGan,core(c.mZhi));
  const ending=stemStar(c.dGan,c.hGan??core(c.dZhi));
  const source=c.hGan===null?'출생 시각이 없어 '+pillar(c.dGan,c.dZhi)+' 일주의 일지 속 본기 '+ILGAN[core(c.dZhi)].slug:
    pillar(c.hGan,c.hZhi!)+' 시주의 천간 '+ILGAN[c.hGan].slug;
  const intro='태어난 '+pillar(c.mGan,c.mZhi)+'월의 지지 '+ZHI_KO[c.mZhi]+' 속 본기는 '+ILGAN[core(c.mZhi)].slug+'입니다. '+ILGAN[c.dGan].slug+' 일간인 대표님에게는 '+month+'입니다. '+work[month].role+'을 떠올려 보세요.';
  return {month,ending,intro,source};
};

// 日과 절기月을 모두 기존 명식의 네 자리와 대조한다. 날짜를 다시 채점하지 않는다.
// 한 날에 여러 관계가 성립할 때는 일지 충부터 짚고, 합이 곧 합화를 뜻한다고 보지 않는다.
function contact(c:Chart,g:number,z:number,unit:'날'|'달'):{basis:string;action:Action}{
  const natalPoints=[
    {title:'일지',pos:'일주',g:c.dGan,z:c.dZhi,action:'business' as const},
    ...(c.hZhi===null||c.hGan===null?[]:[{title:'시지',pos:'시주',g:c.hGan,z:c.hZhi,action:'money' as const}]),
    {title:'월지',pos:'월주',g:c.mGan,z:c.mZhi,action:'contract' as const},
    {title:'연지',pos:'연주',g:c.yGan,z:c.yZhi,action:'partner' as const},
  ];
  const branch=(b:typeof natalPoints[number])=>b.title+' '+ZHI_KO[b.z];
  const day='이'+unit+'의 '+ZHI_KO[z];
  const clash=natalPoints.find(p=>Math.abs(p.z-z)===6);
  if(clash)return {basis:withWord(branch(clash))+' '+day+' 사이에 충이 듭니다.',action:'contract'};
  const same=natalPoints.find(p=>p.z===z&&p.g===g);
  if(same)return {basis:'대표님의 '+pillar(g,z)+' '+same.pos+' 두 글자가 그대로 돌아옵니다. 늘 하던 일의 값을 돌아보세요.',action:same.action};
  const trio=completedTrios(c,z)[0];
  if(trio){
    const [a,b]=trio.branches.filter(x=>x!==z).map(x=>branch(natalPoints.find(p=>p.z===x)!));
    const role=(trio.el-c.dayMasterEl+5)%5;
    const theme=['비겁의 역할 분담','식상의 솜씨','재성의 돈 흐름','관성의 책임','인성의 배움'][role];
    return {basis:withWord(a)+' '+b+'에 '+day+josa(day,'이')+' 더해져 '+trio.name+' '+trio.kind+'의 세 글자가 모입니다. '+theme+'에 주목해 보세요.',
      action:(['partner','business','money','contract','business'] as const)[role]};
  }
  const match=natalPoints.find(p=>(p.z+z)%12===1);
  if(match)return {basis:withWord(branch(match))+' '+day+josa(day,'이')+' 육합을 이룹니다.',action:'partner'};
  const repeat=natalPoints.find(p=>p.z===z);
  if(repeat)return {basis:branch(repeat)+josa(branch(repeat),'이')+' 다시 옵니다. 이 글자 속 본기 '+ILGAN[core(z)].slug+'에서 '+work[stemStar(c.dGan,core(z))].role+'을 읽습니다.',action:repeat.action};
  const tie=natalPoints.find(p=>Math.abs(g-p.g)===5);
  if(tie)return {basis:tie.pos+'의 천간 '+withWord(ILGAN[tie.g].slug)+' 이'+unit+'의 '+ILGAN[g].slug+' 사이에 천간합이 듭니다.',action:'partner'};
  const star=stemStar(c.dGan,core(z));
  return {basis:day+' 속 본기 '+asTopic(ILGAN[core(z)].slug)+' 대표님에게 '+star+'입니다. '+work[star].role+'에 눈길이 갑니다.',action:'business'};
}

function onDay(c:Chart,date:Parts){
  const {gan,zhi}=todayPillar(date.y,date.m,date.d);
  const meet=contact(c,gan,zhi,'날');
  const star=stemStar(c.dGan,gan);
  return {star,action:meet.action,explain:pillar(gan,zhi)+'일의 '+asTopic(ILGAN[gan].slug)+' 대표님에게 '+star+'입니다. '+meet.basis};
}

const bidNotes:Record<'비견'|'겁재'|'정인'|'편인',string> = {
  비견:'내가 마지막까지 결정할 항목을 하나 남겨 두는 날로 읽습니다.',
  겁재:'다른 사람이 맡은 부분까지 한자리에 모아 볼 날로 읽습니다.',
  정인:'근거가 될 자료를 다음 담당자도 찾기 쉽게 정리할 날로 읽습니다.',
  편인:'평소 방식으로 설명이 안 되는 차이를 파고들 날로 읽습니다.',
};

function bid(input:ReportInput,c:Chart,days:Day[]){
  const person=natal(c);
  const chosen=BID_CONDITIONS.find(k=>input.situation?.split(' · ').includes(k));
  const opening=block('실제 마감에서 거꾸로 볼 세 가지',person.intro,
    person.source+'에서 '+person.ending+' 기운을 읽습니다. 마지막에는 '+work[person.ending].bid+' 확인해 보세요.',
    chosen?'‘'+chosen+'’ 상황을 예로 들어 볼게요. '+bidScene[chosen]:
      '예를 들어 검토에 30분, 접수와 확인에 20분이 필요하면 50분입니다. 실제 마감에서 이 시간과 오류에 대응할 여유를 먼저 빼세요.',
    '열흘에 한 번씩, 위 길일 중 준비하는 모습이 다른 날을 골라 봤어요. 하루에 세 가지를 다 확인하셔도 됩니다. 공고에 적힌 접수 기간 밖의 날짜와 시간은 건너뛰세요.');
  const checks=[
    ['원가표에서','예전 견적을 복사했다면 합계부터 보기 전에 단위를 한 줄씩 읽어 보세요. 상자당 10개인 물품을 30개 쓰면 세 상자입니다. 주문 단위가 바뀌면 지난 단가표부터 고쳐야 합니다.'],
    ['제출할 증빙에서','공고가 요구하는 실적 한 건을 골라 증명서에서 발주자와 수행 기간, 인정 금액이 적힌 곳을 찾아보세요. 제안서와 값이 다르면 설명할 근거를 먼저 챙기세요.'],
    ['접수 내역에서','“최종 금액을 확인한 사람과 접수 번호를 확인한 사람은 누구였죠?” 혼자 처리한다면 금액을 검토한 시각과 접수 완료를 확인한 시각을 따로 남겨 보세요.'],
  ];
  const tried=new Set<string>();
  return opening+checks.map(([title,action],i)=>{
    const options=days.slice(i*10,i*10+10).filter(d=>d.branch!=='충'&&Object.prototype.hasOwnProperty.call(bidNotes,d.star));
    // 첫 사례는 무료 발췌에 실리는 첫 길일이다. 이후에는 영업일과 다른 십성을 우선한다.
    const pick=i===0?options[0]:(options.find(d=>!d.off&&!tried.has(d.star))??options.find(d=>!d.off)??options[0]);
    if(!pick)return '';
    const repeat=tried.has(pick.star);
    tried.add(pick.star);
    const {explain}=onDay(c,pick);
    const slot=rankCands(c,'입찰일',[isoOf(pick)])[0]?.goodHours[0];
    const use=pick.off?'이날은 주말이나 휴일입니다. '+['원가 문의','증빙 발급','접수처 문의'][i]+'가 필요하면 실제 업무일을 확인하세요.':
      slot?hour(slot)+'에 시간이 난다면 '+['지난 단가와 지금 단가를 두 칸에 나눠 적어 보세요.','요구한 증빙과 보낼 파일을 하나씩 짝지어 보세요.','접수 완료 여부를 다시 조회할 방법을 찾아보세요.'][i]:
      '오전 7시부터 오후 5시 안에 별도로 짚을 시진이 없습니다. '+['원가 검토','실적 대조','접수 확인'][i]+'에 필요한 시간을 먼저 확보하세요.';
    return block(label(pick)+' · '+title,explain+(repeat?'':' '+bidNotes[pick.star as keyof typeof bidNotes]),action,use);
  }).join('');
}

function compare(a:BigyoRow,b:BigyoRow){
  if(a.offAvoid!==b.offAvoid)return '두 번째 후보는 건제십이신 중 파·위·폐에 들어 뒤로 뒀습니다.';
  if(a.passed!==b.passed)return '세 조건 중 첫 후보는 '+a.passed+'개, 두 번째는 '+b.passed+'개가 맞습니다. 첫 후보에서만 맞는 조건은 ‘'+[
    a.offRank>=0&&b.offRank<0?'일의 목적에 맞는 날':null,
    a.stemOk&&!b.stemOk?'대표님 일간을 돕거나 같은 천간':null,
    !a.chung&&b.chung?'일지와 충하지 않는 날':null,
  ].filter(Boolean).join('’, ‘')+'’입니다.';
  if(a.chung!==b.chung)return '두 날에 같은 수의 조건이 맞아 일지와 충하지 않는 날을 먼저 뒀습니다.';
  if(a.offRank!==b.offRank)return '통과한 조건 수와 일지 충 여부가 같아 이 일에 맞는 건제십이신의 순서로 갈렸습니다.';
  if(a.goodHours.length!==b.goodHours.length)return '앞선 조건이 같아 오전 7시부터 오후 5시 사이에 맞는 시진이 더 많은 날을 먼저 뒀습니다.';
  return '날의 조건과 업무 중 맞는 시진 수까지 같습니다. 먼저 오는 날을 앞에 뒀으니 실제로 준비가 끝나는 쪽을 쓰셔도 됩니다.';
}

function candidates(input:ReportInput,c:Chart){
  const purpose=isPurpose(input.purpose)?input.purpose:'계약일';
  const rows=rankCands(c,purpose,parseCands(input.cands));
  if(rows.length<2)return '';
  const [a,b]=rows;
  const person=natal(c);
  const lead=block(BIGYO_LABEL[purpose]+' · 차례가 갈린 이유',
    label(parts(a.ymd))+'과 '+label(parts(b.ymd))+'을 비교했습니다. '+compare(a,b),
    person.intro,
    person.source+'에서 '+person.ending+' 기운을 읽습니다. 날짜를 정하기 전 '+work[person.ending].finish+' 생각해 보세요.',
    '아래의 원국 해석은 그날 챙길 일을 정할 때 씁니다. 위 순위는 그대로입니다.');
  const used=new Set<Action>();
  return lead+rows.map(r=>{
    const date=parts(r.ymd);
    const {explain,action}=onDay(c,date);
    const angle=([action,'business','money','contract','partner'] as Action[]).find(t=>!used.has(t))!;
    used.add(angle);
    const hours=r.holiday||r.weekend?'쉬는 곳이 많은 날입니다. 업무나 접수가 가능한지 먼저 확인하세요.':
      r.goodHours.length?'업무 중 첫 참고 구간은 '+hour(r.goodHours[0])+'입니다.':
      '업무 시간에 맞는 시진이 따로 없어, 상대와 시간을 맞출 수 있는지가 더 중요합니다.';
    return block(label(date)+' · '+BIGYO_LABEL[purpose]+' 전에',explain+' '+hours,candidateScene[purpose][angle]);
  }).join('');
}

function calendar(c:Chart,days:Day[]){
  const p=natal(c);
  const [scene,cost,sign,collect]=deal[p.ending];
  const lead=block('세 날짜에 한 거래를 놓아 보면',p.intro,
    p.source+'에서 '+p.ending+' 기운을 읽습니다. '+work[p.ending].finish+' 살펴볼게요.',
    '예를 들어 ‘'+scene+'’ 상황이라면 어떨까요? 아래 금액과 조건은 계산을 위한 예시입니다. 이미 정한 지급일이나 서명일은 그대로 지키세요.');
  const titles=['견적에 넣을 몫','서명 전에 건넬 말','입금 뒤 대조할 것'];
  const lines=[cost,sign,collect];
  return lead+contractPairs(days).map(({pick,other},i)=>{
    const focus=onDay(c,pick);
    const alt=onDay(c,other);
    const task=pick.off?'거래처가 쉬면 연락할 문안부터 만들어 놓으세요. ':
      focus.star==='편재'?['수량이 달라질 때를 가정해 볼 날입니다. ','계약을 나눠 진행할 여지를 보세요. ','원래 주문 밖에서 생긴 비용까지 대조해 보세요. '][i]:
        ['처음 약속한 값에 어디까지 들어가는지 보세요. ','금액을 확인할 기록을 남겨 보세요. ','이미 약속한 몫을 대조해 보세요. '][i];
    const fallback=other.off?'휴무라면 내부에서 검토할 때 쓰세요.':alt.star==='편재'?'규모가 달라져도 지킬 조건을 살펴보세요.':'금액과 약정일을 한 번 더 짚어 보세요.';
    return block(label(pick)+' · '+titles[i],focus.explain,task+lines[i],
      '대체일인 '+label(other)+'을 쓰신다면요? '+alt.explain+' '+fallback);
  }).join('');
}

function annualCalendar(c:Chart,now:Parts){
  const {rows}=yearWindow(c,now);
  const p=natal(c);
  const start=block('내 사주로 한 달에 한 가지씩',p.intro,
    p.source+'에서 '+p.ending+' 기운을 읽습니다. 석 달마다 '+work[p.ending].finish+' 한 번씩 확인해 보세요.',
    '열두 달을 같은 질문으로 묶을 필요는 없어요. 절기월이 시작되는 날에 대표님의 어떤 글자와 만나는지 보고, 그달에 쓸 말을 한 줄씩 남겨 볼게요.');
  const titles=['첫 석 달','두 번째 석 달','세 번째 석 달','마지막 석 달'];
  const seen=new Set<string>();
  return start+titles.map((title,i)=>{
    const span=rows.slice(i*3,i*3+3);
    const steps=span.map(({month:m})=>{
      const g=GAN_KO.indexOf(m.name[0] as typeof GAN_KO[number]);
      const z=ZHI_KO.indexOf(m.branchName);
      const {basis,action}=contact(c,g,z,'달');
      const line=([action,'business','money','contract','partner'] as Action[])
        .map(key=>m.actions[key]).find(text=>!seen.has(text))!;
      seen.add(line);
      return label(parts(m.from))+' '+m.term+'부터 '+m.name+'월 · '+m.star+' · '+m.meaning+'. '+basis+' '+line;
    });
    const a=span[0].month;
    return block(title+' · '+a.title,...steps);
  }).join('');
}

// 상품별 기존 유료 장에만 합친다. 날짜형 상품의 기준은 보고서를 펼친 한국 날짜다.
// 연도 선택과 분리해 자정 이후 같은 화면의 PDF를 내려받아도 대상 날짜가 바뀌지 않는다.
export function dateDepth(input:ReportInput,c:Chart,now:string,_selYear:number):Record<string,string>{
  if(input.cat==='bigyo'){
    const html=candidates(input,c);
    return html?{'較詳':html}:{};
  }
  if(!['sajeong','calendar','calendar_year'].includes(input.cat??''))return {};
  const date=parts(now);
  if(input.cat==='calendar_year')return {'曆年':annualCalendar(c,date)};
  const days=calendarDays(c,date);
  return input.cat==='sajeong'?{'擇':bid(input,c,days)}:{'曆詳':calendar(c,days)};
}
