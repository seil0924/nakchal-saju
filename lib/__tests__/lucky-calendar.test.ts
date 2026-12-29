import {expect,it} from 'vitest';
import {forVisit,visitDays,type VisitDay} from '../lucky-calendar';
import {yearSelection} from '../lucky-top';
import {timings,dayThemes,dateHeading,wishTiming,type Theme} from '../lucky-timing';
import {places} from '../lucky-places';
import {balance} from '../lucky-visit';
import {wishes} from '../lucky-guides';
import {chartFromInput} from '../preview';
import {AVOID,officerOf} from '../daypicker-en';
import {todayPillar} from '../engine';

const today='2026-12-29';
const chart=(dob:string)=>balance(chartFromInput(dob,null,'solar',false)!);
const temple=places.find(p=>p.name==='강화 정수사')!;
const forest=places.find(p=>p.name==='서울숲')!;
const dates=(days:VisitDay[])=>days.map(d=>d.ymd);
const year=(target:ReturnType<typeof forVisit>)=>yearSelection(2027,target).days;

it('같은 보완 오행에서 소원·장소·다른 오행의 분포가 각각 실제 추천일에 반영된다',()=>{
  const r=chart('1980-01-01');
  const targets=[forVisit(r,temple,'사업운'),forVisit(r,temple,'가족운'),forVisit(r,forest,'사업운')];
  expect(targets.map(t=>t.element)).toEqual([0,0,0]);
  expect(targets.map(t=>year(t)[0].ymd)).toEqual(['2027-01-15','2027-01-26','2027-01-25']);
  expect(new Set(targets.map(t=>dates(visitDays(today,t)).join())).size).toBe(3);
  const a=forVisit(chart('1951-06-15'),forest,'가족운');
  const b=forVisit(chart('1955-05-25'),forest,'가족운');
  expect([a.branch,a.dayStem,a.element]).toEqual([b.branch,b.dayStem,b.element]);
  expect(dates(visitDays(today,a))).not.toEqual(dates(visitDays(today,b)));
  expect(dates(year(a))).not.toEqual(dates(year(b)));
  expect(visitDays(today,a)).toEqual(visitDays(today,a));
});

it('150곳의 현장 문장과 각 소원의 아홉 가지 날짜 해석이 빠짐없이 준비된다',()=>{
  expect(Object.keys(timings).sort()).toEqual(places.map(p=>p.name).sort());
  const actions=new Set<string>(),questions=new Set<string>(),titles=new Set<string>();
  for(const [a,one,b,two] of Object.values(timings)){
    expect(a!==b&&a in dayThemes&&b in dayThemes).toBe(true);
    actions.add(one);actions.add(two);
  }
  expect(actions.size).toBe(300);
  for(const w of wishes)for(const key of Object.keys(dayThemes)){
    const t=Number(key) as Theme;
    const heading=dateHeading(w,t),question=wishTiming[w].words[t];
    expect(heading&&question).toBeTruthy();
    questions.add(question);titles.add(heading);
  }
  expect(questions.size).toBe(72);
  expect(titles.size).toBe(72);
});

it('150곳 × 8개 소원의 30일·연간 달력에 실제 간지와 맞는 이유, 장소와 소원별 제안을 제공한다',()=>{
  const r=chart('1977-01-01');
  const free=new Set<string>(),paid=new Set<string>();
  for(const place of places){
    const calendars=new Set<string>(),near=new Set<string>();
    for(const wish of wishes){
      const target=forVisit(r,place,wish);
      const days=year(target),short=visitDays(today,target);
      if(short.length!==3||days.length!==12||new Set(days.map(d=>d.scene)).size!==12)throw Error(place.name+' '+wish);
      for(const d of [...days,...short]){
        const [y,m,n]=d.ymd.split('-').map(Number);
        const o=officerOf(new Date(y,m-1,n,12));
        if(d.theme!==o||AVOID.includes(o)||Math.abs(todayPillar(y,m,n).zhi-r.branch)===6)throw Error(d.ymd);
        if(!d.heading||!d.scene||!d.question||!d.reason||/undefined|null|NaN|@|대표님|입찰|거래처|사업운|낙찰운/.test(JSON.stringify(d)))throw Error(JSON.stringify(d));
        if(d.wishMatch!==wishTiming[wish].prefer.includes(d.theme))throw Error(wish);
        const [a,,b]=timings[place.name];
        if(d.placeMatch!==(o===a||o===b))throw Error(place.name);
      }
      const signature=(ds:VisitDay[])=>ds.map(d=>d.heading+d.scene+d.question).join();
      free.add(signature(short));paid.add(signature(days));
      calendars.add(dates(days).join());near.add(dates(short).join());
    }
    if(calendars.size===1||near.size===1)throw Error(place.name+' 소원별 날짜 동일');
  }
  expect(free.size).toBe(1200);expect(paid.size).toBe(1200);
},30000);

it('월별 추천일을 먼저 제외한 뒤 대체일과 주말 대체일을 찾는다',()=>{
  const ctx=forVisit(chart('1980-01-01'),temple,'사업운');
  const skip=new Set(dates(year(ctx)));
  for(const weekend of [false,true]){
    const alternatives=visitDays(today,ctx,weekend,skip);
    expect(alternatives).toHaveLength(3);
    expect(alternatives.every(d=>!skip.has(d.ymd)&&(!weekend||'토일'.includes(d.dow)))).toBe(true);
  }
});
