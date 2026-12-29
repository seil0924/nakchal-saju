import { fits, wishPoints } from './lucky-fit';
import {wishes,wishLabel,type Wish} from './lucky-guides';
import { GAN_EL, ZHI_EL, jdn, pil } from './manse-core';
import { AVOID, officerOf } from './daypicker-en';
import { elCounts, weakElOf, type ElChart } from './taek-house';
import { localYmd } from './kst';
import { distanceKm } from './taek-map';
import { places, type Place } from './lucky-places';

export const elements = [
  { name:'목', hanja:'木', kind:'숲과 오래된 나무', text:'새 가지가 자라는 모습에서 시작과 성장을 읽어요. 나무가 이어진 길에서 올해 키우고 싶은 일 한 가지를 떠올려 보세요.', color:'#216344' },
  { name:'화', hanja:'火', kind:'해돋이와 빛이 드는 전망대', text:'빛은 내 생각을 세상에 드러내는 힘을 상징해요. 시야가 열린 곳에서 마음에만 담아 둔 제안을 한 문장으로 말해 보세요.', color:'#af4424' },
  { name:'토', hanja:'土', kind:'언덕과 넓은 마당', text:'땅은 중심을 잡고 버티는 힘을 상징해요. 너른 뜰에서 잠시 멈춰 바쁠 때도 지키고 싶은 기준을 하나 정해 보세요.', color:'#865716' },
  { name:'금', hanja:'金', kind:'바위와 석탑, 단단한 돌길', text:'바위의 선명한 결처럼 기준을 세우고 정리하는 힘을 떠올려요. 돌길을 걸으며 내가 덜어 내도 될 일 하나를 골라 보세요.', color:'#49586e' },
  { name:'수', hanja:'水', kind:'강과 호수, 바닷길', text:'물은 쉬어 가며 다른 길을 찾는 지혜를 상징해요. 물가에서 서두르던 결정을 잠시 내려놓고 다른 방법도 생각해 보세요.', color:'#1b5c96' },
];

// 풍경에 연결한 상징적 의미. 실제 장소의 효험을 나타내지 않는다.
export const symbols:Record<string,string>={
  목:'싹이 가지를 뻗듯, 작게 시작한 일을 꾸준히 키우는 힘',
  화:'빛이 주위를 밝히듯, 내 생각을 드러내고 첫발을 내딛는 힘',
  토:'흙이 뿌리를 받치듯, 흔들릴 때도 생활과 일의 바탕을 지키는 힘',
  금:'돌의 윤곽이 선명하듯, 기준을 세우고 결정을 내리는 힘',
  수:'물길이 굽어 흐르듯, 한숨 돌리고 다른 길을 찾는 여유',
};

export function balance(chart:ElChart) {
  const counts=elCounts(chart);
  const first=weakElOf(chart);
  const tied=counts.flatMap((value,i)=>value===counts[first]?[i]:[]);
  return {counts,first,tied,branch:chart.dZhi};
}
export type Point={lat:number;lng:number};
export type Listed=Place & {km:number|null};
export function findSpots(region:string,tag:string,query:string,origin:Point|null,prayerOnly=false,wish:Wish|''='',storiesOnly=false) {
  const q=query.replace(/\s/g,'');
  return places.filter(p=>(!prayerOnly||p.prayer) && (!region||p.region===region) && p.tags.includes(tag)
    && fits(p,wish) && (!storiesOnly||p.reference)
    && (!q||(p.area+p.name+p.note+p.guide.wish+p.guide.title+p.guide.why+p.guide.tryIt).replace(/\s/g,'').includes(q)
      ||wishes.some(w=>fits(p,w)&&wishLabel(w).replace(/\s/g,'').includes(q))))
    .map(p=>({...p,km:origin?distanceKm(origin,p):null}))
    .sort((a,b)=>origin?a.km!-b.km!:b.heritage-a.heritage);
}

export type Reading=ReturnType<typeof balance>;
export function elementFor(p:Place,r:Reading){
  return r.tied.find(i=>p.tags.includes(elements[i].name))??r.first;
}

export function national(wish:Wish|''='',region=''){
  return places.filter(p=>fits(p,wish)&&(!region||p.region===region))
    .sort((a,b)=>(b.heritage+wishPoints(b,wish))-(a.heritage+wishPoints(a,wish))
      ||b.access-a.access||a.name.localeCompare(b.name,'ko'));
}

// 맞춤 TOP 3(topThree)는 lib/lucky-top.ts 로 옮겼다. 1위를 결제한 손님에게만 보내려고 서버에서만 계산한다.
export function closest(origin:Point,wish:Wish|'',exclude=''){
  return findSpots('','','',origin,false,wish).filter(p=>p.name!==exclude).slice(0,3);
}

// 낯선 용어인 일간·일지를 방문일의 첫 글자와 두 번째 글자로 설명한다.
export function dateReason(day:{ganji:string;rank:number},element:number){
  const name=elements[element].name;
  if(day.rank===0)return '첫 글자 '+day.ganji[0]+'에 '+name+' 기운이 있어요.';
  if(day.rank===1)return '두 번째 글자 '+day.ganji[1]+'에 '+name+' 기운이 있어요.';
  if(day.rank===2)return '첫 글자 '+day.ganji[0]+'의 '+elements[(element+4)%5].name+' 기운이 '+name+' 기운을 도와요.';
  return '태어난 날의 두 번째 글자와 부딪히지 않는 날이에요.';
}

// 한국 달력의 내일부터 30일. 파·위·폐와 일지 충을 제외하고 일간, 일지, 상생 순으로 본다.
export function visitDays(today:string,branch:number,element:number,weekend=false) {
  const [y,m,d]=today.split('-').map(Number);
  const days=[];
  for(let i=1;i<=30;i++) {
    const date=new Date(y,m-1,d+i,12);
    const dow=date.getDay();
    if(weekend && dow!==0 && dow!==6)continue;
    const n=(jdn(date.getFullYear(),date.getMonth()+1,date.getDate())+49)%60;
    const g=n%10,z=n%12;
    if(Math.abs(z-branch)===6 || AVOID.includes(officerOf(date)))continue;
    const tone=GAN_EL[g];
    const rank=tone===element?0:ZHI_EL[z]===element?1:(tone+1)%5===element?2:3;
    const name=elements[element].name;
    const reason=rank===0?'일간에 '+name+' 기운':rank===1?'일지에 '+name+' 기운':
      rank===2?name+' 기운을 돕는 '+elements[tone].name+'의 날':'내 일지와 충이 없는 날';
    days.push({ymd:localYmd(date),dow:'일월화수목금토'[dow],ganji:pil(g,z),reason,rank});
  }
  return days.sort((a,b)=>a.rank-b.rank).slice(0,3).sort((a,b)=>a.ymd.localeCompare(b.ymd));
}
