import {expect,it} from 'vitest';
import {places} from '../lucky-places';
import {balance,elements,findSpots} from '../lucky-visit';
import {chartFromInput} from '../preview';
import {wishes,wishLabel} from '../lucky-guides';
import {fits} from '../lucky-fit';
import {placePlan,fields} from '../lucky-personal';
import {placeStory} from '../lucky-background';
import {voices} from '../lucky-voice';
import {motifs} from '../lucky-motifs';

it('지명과 소개를 제외하고도 같은 사주와 같은 소원에서 해석·질문·기원법·기도·실천이 각각 150가지다',()=>{
  const names=places.map(p=>p.name).sort();
  for(const dict of [voices,motifs])expect(Object.keys(dict).sort()).toEqual(names);
  const originals=Object.values(voices).flat();
  expect(originals.length).toBe(1500);
  expect(new Set(originals).size).toBe(1500);
  for(const x of Object.values(voices))expect(x).toHaveLength(10);
  const prayers=new Set<string>();
  for(const birth of ['1977-01-01','1979-11-01','1975-12-01','1975-01-01','1975-05-01',null]){
    const r=birth?balance(chartFromInput(birth,null,'solar',false)!):null;
    for(const w of wishes){
      const plans=places.map(p=>placePlan(p,w,r));
      for(const k of ['lesson','connection','why','question','ritual','wishLine','vow','prayer','after'] as const){
        const clean=plans.map((x,i)=>x[k].split(places[i].name).join('').split(x.sight).join('').split(x.focus).join('').replace(/[\s.?!‘’“”,]/g,''));
        if(clean.some(s=>s.length<10||/@|undefined|NaN|null|대표님|투찰|입찰|발주처|거래처/.test(s)))throw Error(w+' '+k);
        expect(new Set(clean).size,birth+' '+w+' '+k).toBe(150);
      }
      for(const x of plans){
        if(!x.prayer.startsWith(x.wishLine)||!x.question.endsWith('?'))throw Error(x.wishLine);
        prayers.add(x.wishLine);
      }
    }
  }
  expect(prayers.size).toBe(1200);
},30000);

it('150곳의 풍경, 현장 동선, 준비 사항이 모두 독립된 원고다',()=>{
  expect(Object.keys(fields).sort()).toEqual(places.map(p=>p.name).sort());
  const copies=Object.values(fields).flat();
  expect(new Set(copies).size).toBe(places.length*3);
  const sentences=copies.flatMap(s=>s.split(/[.?!]/).map(t=>t.trim()).filter(Boolean));
  expect(new Set(sentences).size).toBe(sentences.length);
  const stories=places.map(placeStory);
  for(const k of ['background','onsite'] as const){
    expect(new Set(stories.map(x=>x[k])).size).toBe(places.length);
    expect(stories.every(x=>x[k].length>32)).toBe(true);
  }
  for(const p of places){
    expect(fields[p.name].every(x=>x.length>32)).toBe(true);
    expect(fields[p.name].join(' ')).not.toMatch(/대표님|사업운|회사|발주처|매출|입찰|낙찰운|고객사|사장님/);
  }
});

it('150곳 각각에서 소원을 바꾸면 질문·기원·실천이 바뀌고 사주를 바꾸면 풍경과 연결한 풀이도 달라진다',()=>{
  const charts=['1977-01-01','1979-11-01','1975-12-01','1975-01-01','1975-05-01']
    .map(birth=>balance(chartFromInput(birth,null,'solar',false)!));
  expect(charts.map(r=>r.tied)).toEqual([[0],[1],[2],[3],[4]]);
  const unique=new Set<string>();
  for(const p of places){
    for(const r of [...charts,null]){
      const plans=wishes.map(w=>placePlan(p,w,r));
      for(const k of ['why','prayer','question','after'] as const){
        expect(new Set(plans.map(x=>x[k])).size,p.name+' '+k).toBe(wishes.length);
      }
      for(const x of plans){
        if(!x.sight||!p.tags.includes(x.scene)||!x.onsite||!x.connection||!x.outfit||!x.prayer||!x.question)throw Error(p.name);
        if(r){
          if(x.need!==r.first||x.direct!==p.tags.includes(elements[r.first].name)||!x.chart)throw Error(p.name);
          unique.add([x.landscape,x.sight,x.connection,x.why,x.prayer].join(' '));
        }else if(x.chart)throw Error('생일 미입력 '+p.name);
      }
    }
    for(const w of wishes){
      const plans=charts.map(r=>placePlan(p,w,r));
      for(const k of ['connection','why','prayer','after','question'] as const)expect(new Set(plans.map(x=>x[k])).size,p.name+' '+w+' '+k).toBe(5);
      if(p.guide.wish!==w)expect(plans.every(x=>x.ritual!==p.guide.tryIt)).toBe(true);
    }
  }
  expect(unique.size).toBe(places.length*wishes.length*charts.length);
},30000);

it('화면에 보이는 소원 이름으로 검색하면 해당 소원과 연결된 모든 명당이 보인다',()=>{
  for(const w of wishes){
    const hits=findSpots('','',wishLabel(w),null);
    expect(hits.map(p=>p.name).sort()).toEqual(places.filter(p=>fits(p,w)).map(p=>p.name).sort());
  }
});

it('여러 기운이 똑같이 적으면 추천 순위가 고른 풍경을 유지한다',()=>{
  const p=places.find(p=>p.name==='서울숲')!;
  const r={first:0,tied:[0,4],counts:[0,2,2,2,0],branch:0};
  const plan=placePlan(p,'마음정리',r,4);
  expect(plan.chosen).toBe('수');
  expect(plan.sight).toBe(p.guide.sights['수']);
  expect(plan.chart?.missing).toContain('목·수');
});
