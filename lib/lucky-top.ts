// lib/lucky-top.ts — 내 사주에 맞는 명당 순위. 서버에서만 계산한다.
//
// 1위는 결제한 손님에게만 보낸다. 순위를 화면(브라우저)에서 계산하면 1위가 그대로 실려 나가므로
// 계산을 여기로 옮겼다. 화면은 /api/myeongdang/top 이 준 결과만 그린다.
import 'server-only';
import type { Wish } from './lucky-guides';
import { wishPoints } from './lucky-fit';
import { GAN_EL, ZHI_EL, jdn, pil } from './manse-core';
import { AVOID, officerOf } from './daypicker-en';
import { localYmd } from './kst';
import { elements, elementFor, national, type Reading } from './lucky-visit';

export const GRADE_ORDER='SABL';

// 동률인 최저 오행은 모두 후보로 삼고, 두 번째 풍경도 부족한 쪽을 우선한다.
export function topThree(r:Reading,wish:Wish){
  const sorted=national(wish).filter(p=>r.tied.some(i=>p.tags.includes(elements[i].name)))
    .map(p=>{
      const primary=elementFor(p,r);
      const other=elements.flatMap((e,i)=>i!==primary&&p.tags.includes(e.name)?[r.counts[i]]:[]);
      const support=other.length?Math.max(0,5-2*(Math.min(...other)-r.counts[primary])):3;
      const element=30+support;
      const relevance=wishPoints(p,wish);
      return {...p,primary,element,relevance,total:element+relevance+p.heritage+p.access};
    }).sort((a,b)=>b.total-a.total||b.element-a.element||b.heritage-a.heritage||a.name.localeCompare(b.name,'ko'));
  // 동률이면 대표 풍경을 한 곳씩 우선 배정하고 남은 자리를 총점 순으로 채운다.
  const pending=new Set(r.tied);
  const picked:typeof sorted=[];
  for(const p of sorted){
    if(!pending.size||picked.length===3)break;
    const index=r.tied.find(i=>pending.has(i)&&p.tags.includes(elements[i].name));
    if(index===undefined)continue;
    picked.push({...p,primary:index});
    pending.delete(index);
  }
  for(const p of sorted){
    if(picked.length===3)break;
    if(!picked.some(q=>q.name===p.name))picked.push(p);
  }
  // 뽑힌 세 곳은 등급이 높은 순으로 세운다. 1위는 결제해야 열리므로, 무료로 보이는 2위와 3위보다 등급이 낮으면 안 된다.
  // 어느 세 곳을 뽑는지는 위의 총점이 정하고, 여기서는 그 셋의 순서만 정한다.
  return picked.sort((a,b)=>GRADE_ORDER.indexOf(a.grade)-GRADE_ORDER.indexOf(b.grade)
    ||b.total-a.total||b.element-a.element||b.heritage-a.heritage||a.name.localeCompare(b.name,'ko'));
}

// 한 해 열두 달에서 달마다 하루씩. 가리는 기준은 visitDays 와 같다(파·위·폐일과 일지 충을 빼고 일간, 일지, 상생 순).
// 같은 등급이면 주말을 앞에 두고, 그다음 이른 날을 고른다.
export type YearDay={ymd:string;dow:string;ganji:string;reason:string};
export function yearSelection(year:number,branch:number,element:number){
  let total=0, clash=0, avoided=0;
  const name=elements[element].name;
  const out:YearDay[]=[];
  for(let m=0;m<12;m++){
    let best:(YearDay&{rank:number;weekend:boolean})|null=null;
    for(let d=1;d<=new Date(year,m+1,0).getDate();d++){
      const date=new Date(year,m,d,12);
      const n=(jdn(year,m+1,d)+49)%60;
      const g=n%10,z=n%12;
      total++;
      if(Math.abs(z-branch)===6){clash++;continue;}
      if(AVOID.includes(officerOf(date))){avoided++;continue;}
      const tone=GAN_EL[g];
      const rank=tone===element?0:ZHI_EL[z]===element?1:(tone+1)%5===element?2:3;
      const dow=date.getDay();
      const weekend=dow===0||dow===6;
      if(best&&(best.rank<rank||(best.rank===rank&&(best.weekend||!weekend))))continue;
      const reason=rank===0?'일간에 '+name+' 기운':rank===1?'일지에 '+name+' 기운':
        rank===2?name+' 기운을 돕는 '+elements[tone].name+'의 날':'내 일지와 충이 없는 날';
      best={ymd:localYmd(date),dow:'일월화수목금토'[dow],ganji:pil(g,z),reason,rank,weekend};
    }
    if(best)out.push({ymd:best.ymd,dow:best.dow,ganji:best.ganji,reason:best.reason});
  }
  return {days:out,selection:{total,clash,avoided,eligible:total-clash-avoided,months:out.length}};
}
export function yearDays(year:number,branch:number,element:number):YearDay[]{
  return yearSelection(year,branch,element).days;
}

type Pick=ReturnType<typeof topThree>[number];
export function rankReason(first:Pick,next:Pick){
  if(first.grade!==next.grade) return '선별한 세 곳 중 2위보다 이곳의 전승과 풍경에 담긴 상징을 더 높게 평가했어요. 최종 순위에서는 이 기준을 먼저 봅니다.';
  if(first.total===next.total){
    if(first.element!==next.element)return '2위와 총점이 같아, 내 사주에 적은 기운을 풍경에서 더 많이 만날 수 있는 이곳을 먼저 골랐어요.';
    if(first.heritage!==next.heritage)return '2위와 총점과 오행 점수가 같아, 이곳에 전해지는 이야기와 장소의 상징을 한 번 더 살폈어요.';
    return '2위와 모든 평가 점수가 같아 이름순으로 정했어요. 두 곳 모두 잘 어울려요.';
  }
  const reasons=[
    [first.element-next.element,'다른 풍경에서도 내 사주에 드문 기운을 함께 만날 수 있다는 점이 가장 크게 작용했어요.'],
    [first.relevance-next.relevance,'고른 소원이 이곳의 대표 주제와 바로 맞닿아 있다는 점이 가장 크게 작용했어요.'],
    [first.heritage-next.heritage,'이곳에 전해지는 이야기와 장소 고유의 상징이 더 뚜렷하다는 점이 가장 크게 작용했어요.'],
    [first.access-next.access,'길의 경사나 관람 조건을 고려했을 때 찾아가기 수월하다는 점이 가장 크게 작용했어요.'],
  ] as [number,string][];
  return '2위와 같은 등급에서 '+(first.total-next.total)+'점 앞섰어요. '+reasons.sort((a,b)=>b[0]-a[0])[0][1];
}
