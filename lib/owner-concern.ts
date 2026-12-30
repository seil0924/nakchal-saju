import type { OwnerStage } from './owner-stage';
import type { OwnerTopicKey } from './owner-topics';

// 동업 상대의 정보나 고민의 자유 서술은 받지 않는다. 한 대표의 일곱 고민은 한 권에 포함된다.
export const ownerConcerns = [
  {id:'contracts', topic:'contract', label:'올해 계약이 잘 안 됩니다', brief:'계약이 더딜 때'},
  {id:'income', topic:'money', label:'매출은 있는데 돈이 안 남아요', brief:'남는 돈'},
  {id:'continue', topic:'business', label:'이 일을 계속해도 될까요?', brief:'사업을 이어 갈지'},
  {id:'trust', topic:'partner', label:'믿었던 사람 때문에 힘들어요', brief:'믿음과 동업'},
  {id:'expand', topic:'business', label:'지금 사업을 키워도 될까요?', brief:'사업을 키울 때'},
  {id:'relief', topic:'money', label:'언제쯤 한숨 돌릴 수 있을까요?', brief:'형편이 나아질 때'},
  {id:'start', topic:'business', label:'새 사업을 시작하고 싶어요', brief:'새로 시작할 때'},
] as const satisfies readonly {id:string; topic:OwnerTopicKey; label:string; brief:string}[];
export type OwnerConcern = (typeof ownerConcerns)[number]['id'];
export function concernOf(value:unknown) {
  return ownerConcerns.find(option=>option.id===value);
}
export function concernQuestion(id:OwnerConcern,stage?:OwnerStage) {
  if(stage==='starting'){
    if(id==='contracts')return '첫 계약이 생각보다 늦어집니다';
    if(id==='income')return '시작하면 돈이 남을까요?';
    if(id==='trust')return '누구와 함께 시작할까요?';
    if(id==='expand')return '처음부터 크게 시작해도 될까요?';
    if(id==='continue')return '준비하던 일을 계속해도 될까요?';
  }
  return concernOf(id)!.label;
}

export type ConcernPreview = {
  id:OwnerConcern;
  // 주문서와 목차의 고민 이름은 그대로 두고, 명식으로 좁힌 질문을 별도로 싣는다.
  question:string;
  personal?:{
    question:string;
    trait:string;
    habit:string;
    action:string;
    nextQuestion:string;
    basis:string;
    cycle?:string;
  };
  opening:string;
  basis:string;
  past:string;
  now:string;
  clue:string;
  paidTitle:string;
  excerpt:string;
  lead:string;
  bridge?:{when:string;ask:string;issue:string;order:string;hint:string;echo:string;sharedBasis?:string};
  dates:{from:string;term:string;star:string}[];
};
export type ConcernPreviews = Record<OwnerConcern,ConcernPreview>;

// 기존 풀이의 기질 문장을 첫 화면으로 옮긴 뒤, 명리 근거에서는 중복해서 읽지 않는다.
export function concernBasis(reading:ConcernPreview){
  const habit=reading.personal?.habit;
  return habit && reading.basis.endsWith(habit) ? reading.basis.slice(0,-habit.length).trim() : reading.basis;
}

// 웹과 인쇄본의 기본 풀이 부록에 같은 질문과 해석을 싣는다. 예전 자료에는 personal이 없다.
export function concernRecap(reading:ConcernPreview){
  const {personal,bridge,lead,past,now,clue}=reading;
  return [
    personal?.trait,personal?.habit,concernBasis(reading),personal?.basis,past,
    bridge && bridge.when+' · '+bridge.ask+' '+bridge.echo,
    lead,now,personal?.cycle,clue,personal?.action,
  ].filter((line):line is string=>!!line);
}
export type Consultation = {
  current:ConcernPreview;
  answer?:string[];
  depth?:string[];
  reply?:string[];
  others?:Array<ConcernPreview & {answer:string[];reply?:string[]}>;
};

// 주문 전에는 결과를 장담하지 않고, 실제로 이어지는 비교 한 가지를 알려 준다.
export const insideConcern:Record<OwnerConcern,string>={
  contracts:'대표님 사주에서 서명과 수금을 뜻하는 기운이 각각 어느 달에 오는지 짚고, 새 거래와 재계약의 내년 흐름을 비교합니다.',
  income:'대금이 늦어질 때와 처음부터 내 몫이 작은 때를 나누고, 재물운이 달라지는 시기를 짚습니다.',
  continue:'버거운 일 중에 덜어 낼 몫과 남길 강점을 짚고, 그 기운이 달라지는 때를 살펴봅니다.',
  trust:'사람을 믿고 맡길 때 드러나는 기질과 두 사람의 몫을 나눌 때 살필 점을 내 사주로 읽습니다.',
  expand:'일감이 늘어날 때 내 사주가 감당하는 몫과 규모를 키우기 전 살필 신호를 짚습니다.',
  relief:'부담이 커지는 때와 숨을 고를 여지가 생기는 때를 내 사주와 절기의 변화로 읽습니다.',
  start:'내게 잘 맞는 첫 일감이 무엇일지, 준비하던 일을 손님 앞에 내놓을 때 무엇을 볼지 짚습니다.',
};

// 홈의 가상 인물은 고정이다. 사용자가 입력한 정보와 섞이지 않는다.
export const demoOwner = {birth:'1980-08-04',time:'12:00',gender:'M',cal:'solar',leap:false} as const;
export type DemoPassage = {title:string; lines:string[]};
export type DemoPassages = Record<OwnerConcern,DemoPassage>;
