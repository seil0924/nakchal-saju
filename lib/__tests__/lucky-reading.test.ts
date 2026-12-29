import {expect,it} from 'vitest';
import {wishes} from '../lucky-guides';
import {elements} from '../lucky-visit';
import {topThree,yearSelection,rankReason} from '../lucky-top';
import {readingStory} from '../lucky-reading';
import {placeStory,stories} from '../lucky-background';

it('태어난 시간 유무와 동률을 포함한 모든 오행 분포에서 첫 추천의 배경과 소원이 맞는다',()=>{
  const found=new Set<string>(), prayers=new Set<string>();
  function probe(prefix:number[],left:number){
    if(prefix.length<4){
      for(let n=0;n<=left;n++)probe([...prefix,n],left-n);
      return;
    }
    const counts=[...prefix,left];
    const tied=counts.flatMap((v,i)=>v===Math.min(...counts)?[i]:[]);
    const r={counts,tied,first:tied[0],branch:0};
    for(const wish of wishes){
      const [p,next]=topThree(r,wish);
      const {scene,background,onsite,terrain,source}=placeStory(p);
      const s=readingStory(r,wish,p.primary,terrain);
      if(!tied.includes(p.primary)||!p.guide.sights[elements[p.primary].name]||!s.prayer||!s.outfit||!s.color||!s.after)throw Error(p.name);
      const preview=[background,scene,rankReason(p,next),s.head,s.missing,s.prayer].join(' ');
      if(preview.includes(p.name)||preview.includes(p.area)||/undefined|https:|대표님/.test(preview))throw Error('invalid preview '+p.name);
      if (!onsite || !(source||p.reference?.url)) throw Error('missing source '+p.name);
      prayers.add(s.prayer);
      found.add(p.name);
    }
  }
  probe([],6);probe([],8);
  expect([...found].sort()).toEqual(Object.keys(stories).sort());
  expect(prayers.size).toBe(40);
},30000);
it('방문일 선별 숫자는 실제 제외일의 합과 같고 12개월 모두 해당 달의 날짜를 보여 준다',()=>{
  for(const year of [2027,2028])for(let branch=0;branch<12;branch++)for(let el=0;el<5;el++){
    const {selection:s,days}=yearSelection(year,branch,el);
    expect(s.total).toBe(year===2027?365:366);
    expect(s.clash+s.avoided+s.eligible).toBe(s.total);
    expect(s.months).toBe(12);
    expect(days.every((d,i)=>Number(d.ymd.slice(5,7))===i+1)).toBe(true);
  }
});
