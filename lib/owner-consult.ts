import 'server-only';
import {kstYmd} from './kst';
import {chartFromBirth,type Chart} from './engine';
import type { OwnerStage } from './owner-stage';
import {ownerCycle,type OwnerCycle} from './owner-cycle';
import {ownerTurn} from './owner-turn';
import {comparisonDates} from './concern-months';
import { concernStory } from './concern-story';
import { demoOwner,type DemoPassages, ownerConcerns, concernQuestion, type Consultation, type ConcernPreview, type ConcernPreviews, type OwnerConcern } from './owner-concern';

function compose(chart:Chart, rhythm:OwnerCycle, today:string, stage:OwnerStage|undefined, id:OwnerConcern) {
  const story=concernStory(chart,rhythm,today,stage,id);
  // 첫 문단만 미리 공개한다. 나머지 본문은 승인된 리포트에만 담는다.
  const {opening,basis,past,now,clue,paidTitle}=story;
  const turn=ownerTurn(chart,rhythm,id,stage,today);
  const preview:ConcernPreview={id,excerpt:story.paid[0],question:concernQuestion(id,stage),
    opening:turn.intro??opening,lead:turn.lead,dates:comparisonDates(chart,today,id),basis,past,now,clue,paidTitle};
  return { preview, answer:story.paid, depth:turn.depth };
}

export function freeConcerns(chart:Chart, rhythm:OwnerCycle, today:string, stage?:OwnerStage):ConcernPreviews {
  return Object.fromEntries(ownerConcerns.map(({id})=>[id,compose(chart,rhythm,today,stage,id).preview])) as ConcernPreviews;
}

export function ownerConsult(chart:Chart, rhythm:OwnerCycle, today:string, stage:OwnerStage|undefined, selected:OwnerConcern, unlocked:boolean):Consultation {
  const {preview:current,answer,depth}=compose(chart,rhythm,today,stage,selected);
  if (!unlocked) return {current};
  const others=ownerConcerns.filter(({id})=>id!==selected).map(({id})=>{
    const story=compose(chart,rhythm,today,stage,id);
    return {...story.preview,answer:story.answer};
  });
  return {current,answer,depth,others};
}

// 기존 주문은 첫 질문과 답변을 바꾸지 않고, 새 고민 일곱 가지를 모두 뒤에 싣는다.
export function includedConsults(chart:Chart,rhythm:OwnerCycle,today:string,stage?:OwnerStage) {
  return ownerConcerns.map(({id})=>{
    const {preview,answer}=compose(chart,rhythm,today,stage,id);
    return {...preview,answer};
  });
}

// 홈에서 누구나 볼 수 있는 고정 예시. 개인 명식이나 요청 파라미터를 받지 않는다.
export function publicPassages():DemoPassages {
  const {birth,time,cal,leap}=demoOwner;
  const chart=chartFromBirth(birth,time,cal,leap);
  const today=kstYmd();
  const rhythm=ownerCycle(demoOwner,chart,today);
  return Object.fromEntries(ownerConcerns.map(({id})=>{
    const {paidTitle,paid}=concernStory(chart,rhythm,today,'running',id);
    return [id,{title:paidTitle,lines:paid.slice(0,2)}];
  })) as DemoPassages;
}
