import 'server-only';
import {calendarDays,calendarToday} from './business-window';
import {decisionMonths} from './decision-months';
import type {Chart} from './engine';
import {josa} from './josa';
import {freeFortune} from './owner-fortune';
import {newYearLine} from './newyear-reading';
import {decadeClue} from './decade-reading';
import type {OwnerConcern} from './owner-concern';
import type {OwnerCycle} from './owner-cycle';
import {nextQuestion} from './next-question';
import {nextFocus,nextChoices,type NextTip} from './next-reading';
import {GAN_KO, ZHI_KO} from './siksin';
import type {CatKey} from './report-categories';

// 다음 상품의 무료 범위에서 한 대목만 보여 준다. 다른 사람의 정보나 주문 내역은 쓰지 않는다.
export function nextExcerpt(source:CatKey,c:Chart,today:string,focus?:string,concern?:OwnerConcern,gender?:'M'|'F',rhythm?:OwnerCycle,edition?:{solo?:boolean;catalogVersion?:2}):NextTip {
  const tips:NextTip={};
  const options=nextChoices(source,focus,[],concern,{today,...edition});
  const pillar=GAN_KO[c.dGan]+ZHI_KO[c.dZhi]+' 일주';
  const profile=options.includes('duo')||options.includes('daepyo') ? freeFortune(c) : null;
  if(options.includes('newyear'))tips.newyear={label:pillar+'와 정미년',body:newYearLine(c)};
  // 성별은 브라우저로 보내지 않는다. 개인 대운에 입력이 더 필요한지만 알린다.
  if(options.includes('decade'))tips.decade={
    label:pillar+'의 재물운',body:decadeClue(c,rhythm),needsGender:gender!=='M' && gender!=='F',
  };
  if(profile && options.includes('duo'))tips.duo={label:'먼저 대표님만 보면 · '+pillar,body:profile[3].detail};
  if (options.includes('calendar')) {
    const [y,m,d]=today.split('-').map(Number);
    const week=calendarDays(c,{y,m,d}).slice(1,7).filter(day=>!day.off);
    const money=focus==='card-money'||concern==='income'||concern==='relief';
    const day=(money && week.find(v=>v.star==='정재')) || week.find(v=>v.topic==='계약') || week[0];
    if(day){
      const peek=calendarToday(c,day);
      const body=day.star==='정재'
        ? (money?'정재가 드는 날이에요. 기한이 지난 건이라면 “확인에 더 필요한 서류가 있을까요?”라고 먼저 물어보세요.':
          '정재가 드는 날입니다. 지난번과 단가가 같아도 달라진 작업량은 따로 적어 보내세요.')
        :day.star==='편재'
        ? (money?'편재가 드는 날에는 지난번 잔금과 이번에 추가한 일의 금액을 나눠서 확인해 보세요.':
          '편재가 드는 날에는 물량이 커졌을 때의 단가와 첫 입금일을 함께 적어 보세요.')
        :peek.headline+'이에요. '+(money?'입금이 늦어졌다면 마지막으로 확인한 날짜와 다음에 연락할 담당자를 적어 두세요.':
          '견적을 보낼 때는 답을 받고 싶은 날도 같이 적어 보세요.');
      tips.calendar={label:peek.sub,body};
    }
  }
  if(options.includes('annual')){
    const m=decisionMonths(c,today)[0];
    const [y,month,d]=m.to.split('-').map(Number);
    tips.annual={label:m.name+'월 · '+y+'년 '+month+'월 '+d+'일까지',
      body:'이번 달은 '+m.star+josa(m.star,'이')+' 드는 때입니다. ‘'+m.title+'’부터 짚고, 다음 절기에 상황이 어떻게 바뀌는지 살펴보세요.'};
  }
  if(profile && options.includes('daepyo')){
    const reading=profile[nextFocus(source)==='card-partner'?3:nextFocus(source)==='card-money'?1:0];
    tips.daepyo={label:pillar,body:reading.body};
  }
  for(const target of options){
    const sample=tips[target];
    if(sample)tips[target]={...sample,...nextQuestion(c,source,target,focus,concern)};
  }
  return tips;
}
