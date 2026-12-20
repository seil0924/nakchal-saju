import { it,expect } from 'vitest';
import { chartFromBirth } from '../engine';
import { decisionMonths } from '../decision-months';
import { monthNow } from '../saeun-ilgan';
import { computeReport } from '../report';

const birth='1988-05-21';
const c=chartFromBirth(birth,'09:15','solar',false,'수원');

it('현재 절기부터 열두 달을 공백이나 중복 없이 보여주고 소한의 연도는 직전 입춘으로 잡는다',()=>{
  for(const day of ['2026-01-01','2026-01-15','2026-02-03','2026-02-05','2026-12-31','2028-02-29']){
    const list=decisionMonths(c,day);
    expect(list).toHaveLength(12);
    expect(new Set(list.map(m=>m.term)).size).toBe(12);
    expect(list[0].from<=day && day<=list[0].to).toBe(true);
    expect(list[0].hanja).toBe(monthNow(c.dGan,day)?.cur.ganji);
    for(const [i,m] of list.entries()){
      if(i)expect(Date.parse(m.from)-Date.parse(list[i-1].to)).toBe(86400000);
      expect(m.year).toBe(Number(m.from.slice(0,4))-(m.term==='소한'?1:0));
      expect(decisionMonths(c,m.to)[0]).toEqual(m);
    }
  }
});
it('열 가지 일간에 따라 월간과 본기를 읽고 같은 달에도 네 가지 관점을 구분한다',()=>{
  const stars=new Set(), matches=new Set();
  for(let i=1;i<=60;i++){
    const d=new Date(Date.UTC(1988,0,i)).toISOString().slice(0,10);
    for(const m of decisionMonths(chartFromBirth(d,null),'2026-12-13')){
      stars.add(m.star);
      matches.add(m.relation);
      expect(new Set(Object.values(m.actions)).size).toBe(4);
      expect(m.check).toBeTruthy();
    }
  }
  expect(stars.size).toBe(10);
  expect(matches).toEqual(new Set([null,'충','육합','같은 지지']));
});
it('열람 권한이 있는 대표 사주에만 월별 상세 행동을 제공한다',()=>{
  const input={birth,cat:'daepyo',focusId:'card-contract'};
  const months=computeReport(input,2).months!;
  expect(months).toHaveLength(12);
  for(const level of [0,1]){
    const r=computeReport(input,level);
    expect(r.months).toBeUndefined();
    expect(JSON.stringify(r)).not.toContain(months[0].actions.contract);
  }
  expect(computeReport({...input,cat:'sajeong'},2).months).toBeUndefined();
});

it('정사 일주의 두 정재월과 두 편재월은 다른 일을 묻고 정관월은 실제 서명 전 필요한 근거를 짚는다',()=>{
  const owner=chartFromBirth('1974-05-16','09:20','solar',false,'안양');
  const months=decisionMonths(owner,'2026-12-20');
  const [dec,jan,feb]=months;
  const [oct,nov]=months.slice(-2);
  expect(dec).toMatchObject({from:'2026-12-07',name:'경자',star:'정재',branch:'편관'});
  expect(oct).toMatchObject({from:'2027-10-08',name:'경술',star:'정재',branch:'상관'});
  expect(dec.check).toMatch(/긴급 납품.*정화 일간.*월간 경의 정재.*월지 자의 편관/);
  expect(dec.actions.contract).toMatch(/검수 후 30일/);
  expect(oct.check).toMatch(/더 해 준 작업.*정화 일간.*월간 경의 정재.*월지 술의 상관/);
  expect(oct.actions.contract).toMatch(/포장비.*잔금/);
  expect(oct.actions.money).toMatch(/500원.*100개.*5만 원/);
  expect(jan).toMatchObject({name:'신축',star:'편재',branch:'식신',year:2026});
  expect(nov).toMatchObject({name:'신해',star:'편재',branch:'정관',year:2027});
  expect(jan.actions.contract).toContain('소량');
  expect(nov.actions.contract).toContain('승인');
  expect(feb).toMatchObject({from:'2027-02-04',name:'임인',star:'정관',branch:'정인'});
  expect(feb.actions.contract).toMatch(/납품 확인서.*서명/);
  for(const [a,b] of [[dec,oct],[jan,nov]]) {
    expect(a.meaning).not.toBe(b.meaning);
    for(const topic of ['business','money','contract','partner'] as const) {
      expect(a.actions[topic]).not.toBe(b.actions[topic]);
    }
  }
});

it('무신 일주는 같은 절기에도 다른 근거로 수금과 서명을 읽는다',()=>{
  const months=decisionMonths(chartFromBirth('1993-09-24',null),'2026-12-20');
  const cash=months.find(m=>m.star==='정재')!;
  const sign=months.find(m=>m.star==='정관')!;
  expect(cash).toMatchObject({from:'2027-03-06',name:'계묘',branch:'정관'});
  expect(cash.check).toMatch(/무토 일간.*월간 계의 정재.*월지 묘의 정관/);
  expect(cash.actions.contract).toMatch(/검수.*대금/);
  expect(sign).toMatchObject({from:'2027-05-06',name:'을사',branch:'편인',relation:'육합'});
  expect(sign.check).toMatch(/무토 일간.*월간 을의 정관.*월지 사의 편인/);
  expect(sign.actions.contract).toMatch(/치수.*견적.*서명/);
  // 같은 달을 12개월 수첩의 첫 칸으로 옮겨도 그달의 주문 사례는 바뀌지 않는다.
  expect(decisionMonths(chartFromBirth('1993-09-24',null),cash.from)[0]).toEqual(cash);
});

it('한국 날짜로 소한과 입춘 당일에만 달이 바뀌고, 윤일은 그달에 포함된다',()=>{
  const month=(date:string)=>decisionMonths(c,date)[0];
  expect(month('2027-01-04')).toMatchObject({term:'대설',year:2026,to:'2027-01-04'});
  expect(month('2027-01-05')).toMatchObject({term:'소한',year:2026,to:'2027-02-03'});
  expect(month('2027-02-04')).toMatchObject({term:'입춘',year:2027,from:'2027-02-04'});
  expect(month('2028-02-29')).toEqual(month('2028-03-01'));
  expect(month('2029-02-02').year).toBe(2028);
  expect(month('2029-02-03')).toMatchObject({term:'입춘',year:2029,from:'2029-02-03'});
  for(const invalid of ['2027-02-29','2028-02-30','2027-04-31','2027-13-01','']) {
    expect(()=>month(invalid)).toThrow('달력 기준일');
  }
});

it('열 일간과 육십 월주 어디서 시작해도 열두 달의 장면과 48개 본문에 반복 문장이 없다',()=>{
  const charts=Array.from({length:10},(_,i)=>chartFromBirth('1993-09-'+(10+i),null));
  const allScenes=new Set<string>(),allActions=new Set<string>(),starts=new Set<string>();
  const sign=new Set<string>(),cash=new Set<string>();
  expect(new Set(charts.map(chart=>chart.dGan)).size).toBe(10);
  for(let n=0;n<60;n++){
    const day=new Date(Date.UTC(2026,n,15)).toISOString().slice(0,10);
    for(const chart of charts){
      const months=decisionMonths(chart,day);
      starts.add(months[0].name);
      const actions=months.flatMap(m=>Object.values(m.actions));
      const sentences=actions.flatMap(line=>line.split(/(?<=[.!?])\s+/));
      expect(new Set(months.map(m=>m.meaning)).size).toBe(12);
      expect(new Set(months.map(m=>m.check.split(' (')[0])).size).toBe(12);
      expect(new Set(actions).size).toBe(48);
      expect(new Set(sentences).size).toBe(sentences.length);
      for(const m of months){
        if(m.star==='정관')sign.add(m.branch);
        if(m.star==='정재')cash.add(m.branch);
        allScenes.add(m.meaning);
        for(const text of Object.values(m.actions))allActions.add(text);
      }
    }
  }
  expect(starts.size).toBe(60);
  expect(sign.size).toBe(10);
  expect(cash.size).toBe(10);
  expect(allScenes.size).toBe(60);
  expect(allActions.size).toBe(240);
  for(const action of allActions){
    expect(action).not.toMatch(/undefined|null|NaN|무조건|낙찰|<[^>]*>/);
    expect(action).toMatch(/(?:\.|\?”)$/);
  }
});
