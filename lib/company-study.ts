import 'server-only';
import {type Chart} from './engine';
import {companyDaeun,blockPhases,PHASE_LABEL,yearsAhead,type CompanyChart} from './hoesa';
import {EL,pil,yearGanji} from './manse-core';
import {ILGAN,stemStar} from './ilgan';
import {decisionMonths} from './decision-months';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {storyBlock as block} from './owner-story';

const approach:Record<Star,[string,string,string]>={
  비견:['자체 역량','외주로 보냈던 일 한 건을 직접 맡는 경우','내부 인력이 하던 일을 멈추는 시간도 원가에 들어갔나요?'],
  겁재:['함께 쓰는 돈','두 부서가 같은 장비를 쓸 때의 부담','수리비도 사용 시간에 맞춰 나눴나요?'],
  식신:['반복 주문','두 번째 납품부터 줄어드는 준비 비용','첫 납품에만 든 비용과 매번 드는 비용을 나눠 보세요.'],
  상관:['방식의 변화','고객 요청으로 바꿔 본 공정','견적에 없던 변경은 어느 단계에서 승인받았나요?'],
  편재:['거래처 확장','처음 거래하는 곳의 주문 한 건','외상 한도와 첫 입금 전 필요한 비용을 함께 확인하세요.'],
  정재:['꾸준한 수입','단골의 약정일과 실제 입금일 차이','잔금이 다음 달로 밀리면 어느 지출과 겹칠까요?'],
  편관:['돌발 책임','납기 변경이나 긴급 복구로 늘어난 수고','예비 인력을 부를 수 있는 비용은 얼마인가요?'],
  정관:['약속과 검수','검수가 끝나야 매출을 청구할 수 있는 거래','검사 담당자가 자리를 비우면 누가 대신 확인하나요?'],
  편인:['예외 처리','담당자 한 명만 풀 줄 아는 문제','원인을 찾는 시간에 얼마를 받고 있나요?'],
  정인:['교육과 기록','다음 직원이 같은 일을 배울 때 필요한 기록','작업 순서와 예외를 적어 둔 뒤 문의 전화가 줄었나요?'],
};
const task=['새 고객을 찾는 일','제안하고 보여 주는 일','일정과 비용을 맞추는 일','품질과 조건을 확인하는 일','기록을 모아 계획하는 일'];
const ko=(g:number,z:number)=>GAN_KO[g]+ZHI_KO[z];
const echo=(a:Chart,gan:number)=>approach[stemStar(a.dGan,gan)];
function elements(b:Chart){
  const high=Math.max(...b.dist);
  const all=b.dist.flatMap((n,i)=>n===high?[i]:[]);
  const missing=b.dist.flatMap((n,i)=>n===0?[task[i]]:[]);
  const label=all.map(i=>EL[i]).join('·');
  return {label,essential:all.map(i=>task[i]).join(', '),missing,high};
}
export function companyHero(a:Chart,b:Chart){
  const {label,essential}=elements(b);
  const star=stemStar(a.dGan,b.dGan);
  return {score:0,big:label,unit:'',label:'설립일에 많은 오행',up:true,
    headline:'회사가 커져도 대표님이 직접 맡아야 하는 일은 무엇일까요?',
    sub:'설립일의 여섯 글자에서 '+essential+'에 주목합니다. 대표님의 '+ILGAN[a.dGan].slug+' 일간에 설립일의 '+ILGAN[b.dGan].slug+' 일간은 '+star+'입니다.'};
}
function alignment(a:Chart,b:Chart){
  const {label,essential,missing,high}=elements(b);
  const month=echo(b,b.mGan),personal=echo(a,b.dGan);
  return block('설립일 세 기둥에서 눈에 띄는 일',
    '설립일의 연주는 '+ko(b.yGan,b.yZhi)+', 월주는 '+ko(b.mGan,b.mZhi)+', 일주는 '+ko(b.dGan,b.dZhi)+'입니다. 여섯 글자의 분포는 '+b.dist.map((v,i)=>EL[i]+' '+v).join(' · ')+'입니다.',
    label+' 기운이 '+(label.includes('·')?'각각 ':'')+high+'자리로 가장 많습니다. '+essential+'에 회사의 시간이 얼마나 들어가는지 살펴보세요.',
    missing.length?'겉에 없는 오행에 빗댄 업무는 '+missing.join(', ')+'입니다. 실제로도 담당자가 따로 없는 업무인지 확인해 보세요.':'다섯 오행이 모두 보입니다. 한 사람이 여러 역할을 맡아 업무가 겹치는지도 돌아보세요.')+
    block('대표님이 이번 회의에서 확인할 세 가지',
      '첫째, 설립일 일간을 대표님의 관점에서 읽으면 ‘'+personal[0]+'’이 주제입니다. '+personal[2],
      '둘째, 회사 일간에서 설립 월간을 보면 ‘'+month[0]+'’을 살피는 '+stemStar(b.dGan,b.mGan)+'입니다. '+'‘'+month[1]+'’ 사례를'+' 지난달 기록에서 찾아보세요.',
      '셋째, 두 항목에 들어간 시간을 대표님과 직원이 각자 적어 보세요. 숫자가 가장 많이 다른 한 건을 다음 회의의 첫 안건으로 삼으세요.');
}
export function companyStudy(a:Chart,b:Chart,foundYear:number,selected:number,today:string,paid:boolean){
  const ch:CompanyChart={...b,foundYear,pillars:[pil(b.yGan,b.yZhi),pil(b.mGan,b.mZhi),pil(b.dGan,b.dZhi)]};
  const y=Math.max(foundYear,selected);
  const d=companyDaeun(ch,y,true), phases=blockPhases(ch,d);
  const n=d.curBlock,cur=d.list[n],next=d.list[n+1],start=cur.from+foundYear;
  const peek=echo(b,cur.gan),year=echo(b,yearGanji(y).g);
  const frame=yearsAhead(ch,y,Math.min(8,2101-y));
  const summary=block(start+'~'+(start+9)+'년 · '+ko(cur.gan,cur.zhi)+' 대운',
    (selected<foundYear?'선택한 해는 설립 전이므로 설립 연도인 '+foundYear+'년부터 봅니다. ':'')+
    '설립 연도를 첫해로 삼아 10년씩 읽습니다. '+y+'년은 이 구간의 '+(y-start+1)+'년째입니다. 설립 월주에서 '+(d.forward?'순행':'역행')+'하는 회사 기준입니다.',
    PHASE_LABEL[d.phase]+'의 주제는 ‘'+peek[0]+'’입니다. '+y+'년 세운에서는 ‘'+year[0]+'’도 같이 보세요. '+year[2],
    '설립일 일간과 해마다 바뀌는 천간을 비교했습니다. '+y+'년부터 '+frame.list.length+'년 중 인성·재성으로 도움과 대가를 보는 해는 '+frame.up+'번, 관성으로 책임을 살피는 해는 '+frame.down+'번입니다.');
  const sections=[{mk:'今',tier:'free',t:'회사 흐름 · '+y+'년',html:summary},
    {mk:'法',tier:'full',t:'설립일과 대표님의 사주',html:paid?alignment(a,b):'',teaser:'회사에 일이 몰리는 곳과 회의에서 짚을 세 가지 질문을 읽습니다.'},
    {mk:'運',tier:'full',t:'회사 대운과 '+y+'년부터의 흐름',html:'',teaser:'설립일에서 출발한 10년 주기와 해마다 점검할 거래, 확장과 채용 사례를 봅니다.'}];
  if(!paid)return sections;
  const span=(b0:number,b1:number)=>String(start+b0)+'~'+(start+b1)+'년';
  const transition=block('이번 10년을 세 구간으로 나누면',
    span(0,2)+'은 초반입니다. ‘'+peek[1]+'’ 사례를 모아 처음 예상한 비용과 실제 비용을 한 줄씩 남겨 두기 좋은 때입니다.',
    span(3,6)+'은 중반입니다. '+peek[2]+' 한 번의 거래에서만 생긴 문제인지 반년 넘게 반복됐는지 구분해 보세요.',
    span(7,9)+'은 후반입니다. 다음 '+(start+10)+'년부터의 '+ko(next.gan,next.zhi)+' 대운에서는 ‘'+echo(b,next.gan)[0]+'’에 초점을 옮깁니다. 새 담당자에게 넘길 일 하나를 고른다면 어떤 기록이 필요할까요?');
  const open=Math.max(0,n-6);
  const steps=d.list.slice(open,open+8).map((v,i)=>{
    const first=foundYear+v.from,star=stemStar(b.dGan,v.gan);
    return first+'~'+(first+9)+'년 '+ko(v.gan,v.zhi)+' · '+(v.cur?'기준 연도 포함 · ':'')+PHASE_LABEL[phases[i+open]]+' · '+star+'에서 읽는 '+approach[star][0];
  });
  const byYear=frame.list.map(({year:y0})=>{
    const {g,z}=yearGanji(y0),self=stemStar(a.dGan,g),co=stemStar(b.dGan,g);
    return y0+'년 '+ko(g,z)+' · 대표님 '+self+' · 회사 '+co+'\n'+approach[co][2];
  });
  const base=Number(today.slice(0,4))===y?today:String(y)+'-01-01';
  const intervals=decisionMonths(b,base).filter(m=>m.from.startsWith(String(y))||m.to.startsWith(String(y)));
  // 양력 1월 초에는 지난 대설월과 소한월이 모두 들어가므로 12월 대설월을 별도로 포함한다.
  if(intervals.at(-1)!.to.slice(0,4)===String(y))intervals.push(decisionMonths(b,y+'-12-31')[0]);
  const monthly=intervals.map(m=>(m.from<y+'-01-01'?'1월 초':Number(m.from.slice(5,7))+'월 '+Number(m.from.slice(8))+'일 '+m.term)+' · '+m.name+'월 · '+m.star+' · '+m.title+'\n'+m.meaning);
  const theme=approach[stemStar(b.dGan,cur.gan)][0], annual=approach[stemStar(b.dGan,yearGanji(y).g)][0];
  sections[2].html=transition+block('회사 대운 여덟 구간',...steps)+block('해마다 달라지는 거래의 기준',...byYear)+
    block(y+'년 회사의 절기월별 흐름','조회 시점이 속한 달부터 연말까지, 다른 해를 고르면 그해의 첫 달부터 봅니다. 절기가 드는 한국 날짜를 기준으로 잡았습니다.',...monthly)+
    block('확장과 차입, 채용을 같은 장부에 놓으면',
      '대운에서 읽은 ‘'+theme+'’, 그해의 ‘'+annual+'’ 두 주제를 한 주문에 대입해 볼게요. 다음은 판단을 돕는 가상 금액입니다.',
      '확장할 때는 먼저 들어갈 돈을 봅니다. 계약금이 300만 원이고 재료와 외주에 550만 원이 들면 잔금 전까지 250만 원을 회사가 부담합니다.',
      '차입을 검토한다면 잔금이 늦는 경우도 적어 보세요. 입금 전에 원리금 80만 원이 나간다면 그때 필요한 현금은 330만 원입니다.',
      '채용할 때 한 달 총비용 300만 원이 같은 기간에 더 들면 630만 원입니다. 이후에도 인건비가 계속 나가니 다음 달 확정 주문으로 충당할 수 있는지 따로 보세요.',
      '실제 판단에는 통장 잔액과 지급 약정, 고용 조건을 적용하세요. 명리 해석만으로 대출이나 채용 여부를 정할 수는 없습니다.');
  return sections;
}
