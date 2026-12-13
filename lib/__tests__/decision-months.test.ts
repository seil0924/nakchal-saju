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
