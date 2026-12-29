import 'server-only';
import type { Chart } from './engine';
import type { OwnerCycle } from './owner-cycle';
import { ownerStory } from './owner-story';
import { ninetyDays } from './business-ninety';
import { annualReading } from './business-annual';
import { partnership } from './business-partnership';
import type { Section, Hero } from './report-copy';
import type { DeepKey } from './report-categories';
type PlanOptions={solo?:boolean; annual?:{date:string;rhythm:OwnerCycle}};
export function businessPlan(key:DeepKey,chart:Chart,rhythm:OwnerCycle,partner:string|null|undefined,today:string,paid=false,options:PlanOptions={}) {
  const owner=ownerStory(chart,rhythm);
  const solo=key==='strategy' && options.solo===true;
  const chapters:Section[]=[];
  function add(mk:string,t:string,html:string,teaser?:string) {
    chapters.push({mk,t,html,free:!teaser,tier:teaser?'full':'free',teaser});
  }
  const hero:Hero={score:0,big:key==='duo'?'두 사람':key==='annual'?'열두 달':'90일',unit:'',up:true,
    headline:key==='duo'?'같이 일하면 누가 무엇을 맡을까요?':key==='annual'?'이번 절기부터 한 해의 사업 계획':'대표와 동업자가 같이 실행할 계획',
    label:owner.title,sub:owner.story};
  if(solo)hero.headline='혼자 결정할 때, 앞으로 90일 동안 무엇부터 살필까요?';
  if(key!=='annual' && !solo) {
    const pair=partnership(chart,rhythm,partner,today);
    if(key==='duo'){
      hero.label=pair.label;
      if(paid) hero.headline=pair.paidHeadline;
      hero.sub=paid?pair.paidSub:pair.sub;
    }
    add('伴序','같은 부탁을 들었을 때',pair.opening);
    add('伴役','가격을 말할 사람과 확인할 사람',pair.jobs,'지금 맡을 일과 일주일 뒤 서로 바꿔 볼 일을 나눕니다.');
    add('伴財','잔금이 늦을 때 정산하는 순서',pair.money,'600만 원 중 400만 원만 들어온 경우, 먼저 낸 돈과 손실을 나눠 계산합니다.');
    add('伴決','의견이 갈릴 때 남길 말',pair.conflict,'일정 변경과 동업 종료를 앞두고 합의할 문장을 담았습니다.');
    add('伴時','입춘부터 바뀌는 두 사람의 3년',pair.years,'해마다 달라지는 두 사람의 역할과 함께 결정할 일을 짚습니다.');
  }
  if(key!=='duo'){
    const fixed=options.annual;
    const year=annualReading(chart,fixed?.rhythm??rhythm,fixed?.date??today,!!fixed);
    if(key==='annual'){
      hero.headline=paid?year.paidHeadline:year.headline;
      hero.label=year.label;
      hero.sub=paid?year.paidSub:year.sub;
    }
    add('年序',fixed?'열두 절기월의 사업 계획과 월별 사례':'이번 한 해의 출발점',year.opening);
    year.periods.forEach((p,i)=>add('年'+'一二三四'[i],p.title,p.html,p.teaser));
    add('年策','남길 현금과 재계약 날짜',year.closing,'입금이 늦어진 달의 현금과 재계약 60일·30일·7일 전의 할 일을 짚습니다.');
  }
  if(solo){
    add('策','혼자 운영하는 사업의 90일 자금 계획',ninetyDays(chart,rhythm,null,today),
      '첫 주문에 필요한 현금과 입금이 30일씩 밀릴 때 남는 돈을 계산하고, 다음 주문을 받기 전에 점검할 질문을 정합니다.');
  }else if(key==='strategy' && partner){
    add('策','두 사람이 함께 실행할 90일',ninetyDays(chart,rhythm,partner,today),
      '오늘부터 30일씩 두 사람의 역할을 나누고 입금이 한 달씩 늦어진 경우까지 계산합니다.');
  }
  return {hero,chapters};
}
