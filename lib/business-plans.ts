import 'server-only';
import type { Chart } from './engine';
import type { OwnerCycle } from './owner-cycle';
import { ownerStory, storyBlock as block } from './owner-story';
import { annualReading } from './business-annual';
import { partnership } from './business-partnership';
import type { Section, Hero } from './report-copy';
import type { DeepKey } from './report-categories';
export function businessPlan(key:DeepKey,chart:Chart,rhythm:OwnerCycle,partner:string|null|undefined,today:string,paid=false) {
  const owner=ownerStory(chart,rhythm);
  const chapters:Section[]=[];
  function add(mk:string,t:string,html:string,teaser?:string) {
    chapters.push({mk,t,html,free:!teaser,tier:teaser?'full':'free',teaser});
  }
  const hero:Hero={score:0,big:key==='duo'?'두 사람':key==='annual'?'열두 달':'90일',unit:'',up:true,
    headline:key==='duo'?'같이 일하면 누가 무엇을 맡을까요?':key==='annual'?'이번 절기부터 한 해의 사업 계획':'대표와 동업자가 같이 실행할 계획',
    label:owner.title,sub:owner.story};
  let assignment='';
  if(key!=='annual') {
    const pair=partnership(chart,rhythm,partner,today);
    assignment=pair.assignment;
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
    const year=annualReading(chart,rhythm,today);
    if(key==='annual'){
      hero.headline=paid?year.paidHeadline:year.headline;
      hero.label=year.label;
      hero.sub=paid?year.paidSub:year.sub;
    }
    add('年序','이번 한 해의 출발점',year.opening);
    year.periods.forEach((p,i)=>add('年'+'一二三四'[i],p.title,p.html,p.teaser));
    add('年策','남길 현금과 재계약 날짜',year.closing,'입금이 늦어진 달의 현금과 재계약 60일·30일·7일 전의 할 일을 짚습니다.');
  }
  if(key==='strategy'){
    add('策','두 사람이 함께 실행할 90일',block('30일 · 첫 유료 실험',owner.test,assignment,'각자 쓴 시간을 기록하고, 공짜로 넘긴 일까지 포함해 다음 단가를 정하세요.')+
      block('60일 · 회수와 권한',owner.money,owner.trial,'웹 리포트 부록의 ‘운영 자금 계산하기’에 실제 예정 금액을 넣고, 입금이 늦어질 때에도 두 사람이 감당할 금액을 정하세요.')+
      block('90일 · 같은 조건으로 다시 할 수 있을까요?',owner.terms,'한 번 더 팔렸는지, 실제 입금 뒤 두 사람의 시간을 뺀 몫이 남았는지, 한 명이 비워도 납품이 되는지 대조하세요. 해결되지 않은 항목이 있다면 다음 한 건은 규모를 유지하고 그 조건만 바꿔 보세요.'),'세 풀이에서 확인한 조건에 맞춘 실행안과 입금 지연 계산표입니다.');
  }
  return {hero,chapters};
}
