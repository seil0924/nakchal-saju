import {GAN_EL,ZHI_EL,jdn,pil} from './manse-core';
import {AVOID,officerOf} from './daypicker-en';
import {localYmd} from './kst';
import {elements,elementFor,type Reading} from './lucky-visit';
import type {Place} from './lucky-places';
import type {Wish} from './lucky-guides';
import {motifs} from './lucky-motifs';
import {fillPhrase} from './lucky-voice';
import {dateHeading,dayThemes,timings,wishTiming,type Theme} from './lucky-timing';

export function forVisit(reading:Reading,place:Place,wish:Wish,element=elementFor(place,reading)){
  return {branch:reading.branch,dayStem:reading.dayStem,element,counts:reading.counts,place,wish};
}
export type VisitTarget=ReturnType<typeof forVisit>;
export type VisitDay={
  ymd:string;dow:string;ganji:string;reason:string;theme:Theme;
  heading:string;scene:string;question:string;wishMatch:boolean;placeMatch:boolean;
};

// 장소의 두 대표 주제에 들지 않는 날은 그날의 의미를 이곳의 고유한 풍경에 비춘다.
const reflections:Record<Theme,string>={
  0:'@을 눈에 담고, 첫걸음을 뗄 순간을 그려 보세요.',
  1:'@을 바라보며 마음에 걸리던 생각 하나를 잠시 놓아 주세요.',
  2:'@을 천천히 눈에 담으며 내게 더 필요한 것을 생각해 보세요.',
  3:'@을 바라보며 요즘 내 마음이 어디로 기울었는지 살펴보세요.',
  4:'@을 마음에 새기고, 내 선택을 지켜 줄 기준 하나를 정해 보세요.',
  5:'@을 떠올릴 때마다 다시 이어 갈 작은 약속을 골라 보세요.',
  8:'@을 마지막 장면 삼아, 소원을 이룬 나에게 한마디 건네 보세요.',
  9:'@을 기억에 담듯, 그동안 얻은 것을 하나씩 헤아려 보세요.',
  10:'@을 다른 각도에서 바라보며 아직 생각해 보지 않은 길을 떠올려 보세요.',
};

// 같은 오행이어도 날짜의 첫 글자에 따라 떠올릴 이미지가 달라진다.
const images=['곧게 자라는 나무','유연한 덩굴','멀리 비추는 해','곁을 밝히는 등불','흔들림 없는 산','씨앗을 품는 밭','단단한 쇠','세공한 보석','넓게 흐르는 강','흙을 적시는 이슬'];

function evaluate(date:Date,g:number,z:number,theme:Theme,{element,counts,place,wish,dayStem}:VisitTarget){
  const stem=GAN_EL[g],root=ZHI_EL[z],name=elements[element].name;
  const rank=stem===element?0:root===element?1:(stem+1)%5===element?2:3;
  const other=stem===element?root:root===element?stem:undefined;
  const complement=other!==element?other:undefined;
  const dow=date.getDay(),ganji=pil(g,z);
  const wishIndex=wishTiming[wish].prefer.indexOf(theme);
  const [first,one,second,two]=timings[place.name];
  const placeScore=theme===first?8:theme===second?6:0;
  const action=theme===first?one:theme===second?two:'';
  const extra=complement!==undefined?Math.max(0,4-2*counts[complement]):0;
  const sight=complement!==undefined?place.guide.sights[elements[complement].name]:undefined;
  // 편집 기준. 보완 오행, 다른 드문 기운, 소원, 그 장소의 두 주제와 실제 풍경을 함께 평가한다.
  // 순번, 이름, 난수나 생일 해시는 쓰지 않는다. 날짜가 겹쳐도 억지로 다른 날을 배정하지 않는다.
  const score=[12,10,6,0][rank]+(dayStem===g?3:0)+extra+(sight?4:0)
    +(wishIndex<0?0:[9,7,5][wishIndex])+placeScore;
  function describe():VisitDay{
    const a='갑을병정무기경신임계'[g]+'('+ganji[0]+')',b='자축인묘진사오미신유술해'[z]+'('+ganji[1]+')';
    const scarce=counts[element]===0?'사주에 드러나지 않은 ':counts[element]===1?'사주에 한 번만 보이는 ':'사주에 적은 ';
    let reason=rank===0?images[g]+'에 빗대는 '+a+'에서 '+scarce+name+' 기운을 읽었어요.':
      rank===1?scarce+name+' 기운이 이날 두 번째 글자 '+b+'에 담겨 있어요.':
      rank===2?a+'의 '+elements[stem].name+' 기운이 '+scarce+name+' 기운을 북돋아요.':
      '태어난 날의 지지와 충이 없어요. '+(wishIndex>=0||action?name+' 기운이 뚜렷하지 않아 이날의 뜻에 더 무게를 뒀어요.':'다른 추천일이 어렵다면 이 날짜도 고려해 보세요.');
    if(complement!==undefined&&(sight||extra)){
      const more=elements[complement].name;
      reason+=sight?' '+(extra?'내게 드문 ':'함께 든 ')+more+' 기운은 '+fillPhrase('@과 통해요.',sight):
        ' 내게 드문 '+more+' 기운도 함께 있어요.';
    }
    if(dayStem===g)reason+=' 태어난 날과 첫 글자 '+a+'도 같아요.';
    return {ymd:localYmd(date),dow:'일월화수목금토'[dow],ganji,theme,reason,
      wishMatch:wishIndex>=0,placeMatch:!!action,
      heading:dateHeading(wish,theme),scene:action||fillPhrase(reflections[theme],motifs[place.name][0]),
      question:wishTiming[wish].words[theme]};
  }
  return {score,rank,theme,weekend:dow===0||dow===6,describe};
}

// 연간 달력과 30일 목록의 날짜 경계·제외 조건·채점은 항상 함께 바뀐다.
export function chooseDates(start:Date,length:number,target:VisitTarget,limit:number,
  {weekend=false,skip=new Set<string>(),preferWeekend=false}={}){
  let clash=0,avoided=0;
  const choices=[];
  for(let i=0;i<length;i++){
    const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i,12);
    const n=(jdn(date.getFullYear(),date.getMonth()+1,date.getDate())+49)%60;
    if(Math.abs(n%12-target.branch)===6){clash++;continue;}
    const theme=officerOf(date);
    if(AVOID.includes(theme)||!(theme in dayThemes)){avoided++;continue;}
    if(weekend&&date.getDay()!==0&&date.getDay()!==6)continue;
    if(skip.size&&skip.has(localYmd(date)))continue;
    choices.push(evaluate(date,n%10,n%12,theme as Theme,target));
  }
  // 원래 날짜순이므로 같은 점수와 오행 조건이면 이른 날, 연간 달력만 주말 우선.
  choices.sort((a,b)=>b.score-a.score||a.rank-b.rank||
    (preferWeekend?Number(b.weekend)-Number(a.weekend):0));
  // 30일 목록은 같은 의미의 차선책보다 오행·소원·장소 중 한 가지 이상이 맞는 다른 주제를 우선한다.
  const selected:typeof choices=[];
  const used=new Set<Theme>();
  while(choices.length&&selected.length<limit){
    const different=choices.findIndex(c=>c.score>0&&!used.has(c.theme));
    const [choice]=choices.splice(Math.max(different,0),1);
    selected.push(choice);
    used.add(choice.theme);
  }
  const days=selected.map(d=>d.describe()).sort((a,b)=>a.ymd.localeCompare(b.ymd));
  return {days,clash,avoided};
}

export function visitDays(today:string,target:VisitTarget,weekend=false,skip=new Set<string>()){
  const [y,m,d]=today.split('-').map(Number);
  const {days}=chooseDates(new Date(y,m-1,d+1,12),30,target,3,{weekend,skip});
  return varyScenes(days,target.place);
}

// 같은 건제의 날이 여러 번 뽑힌 달에는 해당 풍경을 다른 각도로 보게 한다.
// 날짜 점수나 추천 순서에는 영향을 주지 않는다.
const monthViews=[
  '새해 첫 장면으로 @을 마음에 담아 보세요.',
  '@을 눈에 담고, 새해에 먹었던 마음이 지금도 같은지 돌아보세요.',
  '@을 바라보며 올봄의 나에게 짧은 편지를 써 보세요.',
  '@을 멀리서 한 번, 가까이서 한 번 보는 상상을 해 보세요.',
  '@을 함께 보고 싶은 사람에게 이 풍경을 어떻게 들려줄지 생각해 보세요.',
  '@을 보며 지난 반년 동안 나를 버티게 해 준 힘을 떠올려 보세요.',
  '남은 반년을 그려 보며 @을 사진 한 장처럼 마음에 남겨 보세요.',
  '@을 천천히 살펴보며 처음에는 놓쳤던 작은 부분을 찾아보세요.',
  '@을 보며 올가을 가장 반가울 변화를 한 가지 그려 보세요.',
  '@을 오래 바라보고 오늘의 마음에 어울리는 이름을 붙여 보세요.',
  '한 해를 돌아보며 @을 닮은 순간이 있었는지 생각해 보세요.',
  '@을 올해의 마지막 엽서에 담는다면 누구에게 보내고 싶나요?',
];
export function varyScenes(days:VisitDay[],place:Place){
  const seen=new Set<string>();
  return days.map(day=>{
    if(!seen.has(day.scene)){seen.add(day.scene);return day;}
    const month=Number(day.ymd.slice(5,7))-1;
    return {...day,scene:fillPhrase(monthViews[month],motifs[place.name][0])};
  });
}
