import type {Wish} from './lucky-guides';
import {link1} from './lucky-link-1';
import {link2} from './lucky-link-2';
import {link3} from './lucky-link-3';
import {question1} from './lucky-question-1';
import {question2} from './lucky-question-2';
import {question3} from './lucky-question-3';
import {localVoice,fillPhrase} from './lucky-voice';
import type {Place} from './lucky-places';
import {elements,elementFor,type Reading} from './lucky-visit';
import {chartWords,wishWords} from './lucky-reading';
import {field1} from './lucky-field-1';
import {field2} from './lucky-field-2';
import {field3} from './lucky-field-3';

// 공개 지도에서도 사용할 수 있는 개별 관찰 기록. 맞춤 1위의 순위·전승 원고와 연간 방문일은 서버에 둔다.
export const fields={...field1,...field2,...field3};
type Five=[string,string,string,string,string];
// 사주의 약한 오행을 소원의 구체적인 고민과 연결한다. 목·화·토·금·수 순서.
const intentions:Record<Wish,Five>={
  재물운:['푼돈을 모으는 끈기','돈 걱정을 편히 이야기할 용기','갑작스러운 지출에도 일상을 지킬 여유','아낄 돈과 기쁘게 쓸 돈을 가르는 눈','돈의 흐름을 알아보는 눈'],
  사업운:['서툰 시작을 받아들일 용기','내 장점을 먼저 말해 볼 용기','바쁜 날에도 내 생활을 지키며 오래 일할 힘','내가 맡을 일의 경계를 정하는 힘','익숙한 길 밖에서도 내 가능성을 살펴볼 여유'],
  '계약·낙찰운':['다음 기회도 준비하는 힘','서로 기대하는 것을 솔직하게 물어볼 용기','기다림이 길어져도 처음 약속을 지키는 힘','무리한 조건을 가려낼 눈','답을 재촉하고 싶은 순간에 한 발 물러설 여유'],
  합격운:['매일 쌓아 가는 실력','긴장한 순간에도 준비한 말을 꺼낼 용기','시험장에서 평소처럼 해낼 힘','정답을 고르기 전에 문제의 조건을 가려내는 눈','한 문제에 매이지 않을 여유'],
  인연운:['새로운 만남을 천천히 이어 가는 마음','첫마디를 먼저 건네는 용기','작은 약속이 신뢰로 쌓이게 하는 꾸준함','나도 상대도 편한 거리를 알아보는 눈','내 말보다 상대의 이야기에 귀 기울일 여유'],
  가족운:['가족의 첫걸음을 믿는 마음','걱정에 가려진 사랑을 말로 꺼낼 용기','바쁜 날에도 식구들과 함께할 시간을 지키는 힘','가족의 몫을 존중할 지혜','식구들 말을 들어 줄 여유'],
  소원성취:['막연한 바람을 오늘의 한 걸음으로 옮기는 힘','남의 기대에 묻힌 내 진심을 알아볼 용기','작은 실천을 매일 이어 갈 끈기','여러 소원 중 지금 우선순위를 정하는 힘','뜻대로 되지 않는 날에도 다른 방법을 찾는 지혜'],
  마음정리:['즐거움을 되찾는 힘','말하지 못했던 마음을 있는 그대로 인정할 용기','흔들리는 날에도 익숙한 일상으로 돌아올 힘','내가 책임질 일과 내려놓을 걱정을 구분하는 눈','나에게 쉴 틈을 줄 여유'],
};
function particle(s:string,withFinal:string,without:string){
  return (s.charCodeAt(s.length-1)-0xac00)%28===0?without:withFinal;
}
const objectOf=(s:string)=>s+particle(s,'을','를');
// 비공개 1위의 공개 풍경은 본문의 장소별 문장과 대조해서 이름을 알 수 없도록 별도로 쓴다.
export function previewReason(w:Wish,i:number,scene:string){
  const desired=intentions[w][i];
  return [
    scene+'에서 읽은 목 기운을 지금의 소원에 빗대면 ‘'+desired+'’'+particle(desired,'이에요.','예요.'),
    scene+'에 깃든 화 기운을 내 소원에 비춰 보면, ‘'+desired+'’'+particle(desired,'이라는','라는')+' 뜻이 돼요.',
    scene+'에서 읽은 토 기운은 내가 바라는 변화의 바탕, 곧 '+objectOf(desired)+' 떠올리게 해요.',
    scene+'에서 눈여겨볼 금 기운은 이번 소원에서 ‘'+desired+'’'+particle(desired,'으로','로')+' 읽혀요.',
    scene+'에서 읽은 수 기운을 내 소원에 연결하면, ‘'+desired+'’'+particle(desired,'이','가')+' 중요해져요.',
  ][i];
}

const topics:Record<Wish,Five>={
  재물운:['조금씩 모으고 싶은 돈','말 못 한 돈 걱정','생활비에 대한 고민','내 소비 습관','이번 달의 돈 흐름'],
  사업운:['새로 시작하고 싶은 일','남에게 보여 주고 싶은 나의 재능','일과 내 생활의 균형','내가 맡은 일의 무게','다른 길을 찾고 싶은 마음'],
  '계약·낙찰운':['새로 찾아올 기회','기다리던 소식','처음 주고받은 약속','선뜻 대답하기 어려운 제안','답을 기다리는 마음'],
  합격운:['그동안 쌓은 실력','긴장할 때의 내 모습','시험을 앞둔 일상','시험에서 자주 하는 실수','풀리지 않던 문제'],
  인연운:['새로운 인연에 대한 기대','아직 못 건넨 첫마디','함께하고 싶은 하루','내게 편안한 관계','상대에게 듣고 싶은 이야기'],
  가족운:['우리 가족의 새로운 시작','가족에게 전하지 못한 마음','가족과 함께하는 시간','가족을 돕고 싶은 마음','요즘 식구들의 속마음'],
  소원성취:['내 소원의 첫걸음','오래 품은 진짜 바람','소원을 위해 이어 온 노력','가장 간절한 소원','아직 찾지 못한 방법'],
  마음정리:['잊고 있던 즐거움','말하지 못한 내 속마음','지친 날의 내 일상','내 몫처럼 느껴지는 걱정','지금 답이 없는 고민'],
};
const questions={...question1,...question2,...question3};
const links={...link1,...link2,...link3};
export function placePlan(p:Place,wish:Wish,r:Reading|null,primary?:number){
  const [landscape,onsite,outfit]=fields[p.name];
  const tags=Array.from(p.tags,t=>elements.findIndex(e=>e.name===t));
  // 맞춤 순위가 동률을 풀면서 지정한 오행을 유지한다. 직접 연 장소는 겹치는 풍경을 먼저 본다.
  const need=r?(primary??elementFor(p,r)):tags[0];
  const direct=tags.includes(need);
  const view=direct?need:r?tags.reduce((a,b)=>r.counts[b]<r.counts[a]?b:a):tags[0];
  const scene=elements[view].name;
  const sight=p.guide.sights[scene];
  const chosen=elements[need].name;
  const own=wish===p.guide.wish;
  const words=wishWords(wish,need);
  const chart=r?chartWords(r):null;
  const v=localVoice(p.name,wish,need);
  const connection=fillPhrase(links[p.name],intentions[wish][need]);
  const heading=!chart?sight+' · '+scene+' 기운':direct?
    sight+' · 내 사주에 적은 '+chosen+' 기운':
    sight+' · '+scene+'의 풍경에서 '+chosen+' 기운 떠올리기';
  return {
    ...words,landscape,onsite,outfit,need,scene,sight,chosen,direct,chart,own,
    heading,connection,why:v.lesson+' '+connection,
    question:fillPhrase(questions[p.name],topics[wish][need]),
    ritual:v.ritual,image:v.image,prayer:v.prayer,wishLine:v.wishLine,vow:v.vow,after:v.after,lesson:v.lesson,
    focus:intentions[wish][need],
  };
}
