import { expect, it } from 'vitest';
import { compareQuote } from '../quote-math';
import { computeReport } from '../report';

const sample={fee:300000,cost:60000,hours:2,extra:3};
it('기본 작업, 추가 작업, 처음 단가 유지에 필요한 추가 대금을 구분한다',()=>{
  expect(compareQuote(sample)).toEqual({remaining:240000,planned:120000,actual:48000,additional:360000});
  expect(compareQuote({...sample,extra:0})?.additional).toBe(0);
  expect(compareQuote({...sample,fee:100,cost:0,hours:3,extra:1})?.additional).toBe(34);
  expect(compareQuote({...sample,cost:400000})?.additional).toBeNull();
  expect(compareQuote({...sample,cost:300000})?.additional).toBeNull();
  for(const n of [-1,0,1.1,Infinity,NaN,10000]) expect(compareQuote({...sample,hours:n})).toBeNull();
  expect(compareQuote({...sample,fee:100000000000})).toBeNull();
});
it('대표 사주를 열람할 권한이 있는 리포트에만 명식별 예시를 싣는다',()=>{
  const input={birth:'1993-09-24',cat:'daepyo',focusId:'card-money'};
  for(const level of [0,1]){
    const free=computeReport(input,level);
    expect(free).not.toHaveProperty('quote');
    expect(JSON.stringify(free)).not.toContain('첫 시안과 세 번의 수정');
  }
  expect(computeReport(input,2).quote).toMatchObject({...sample,group:'식상',monthStar:'상관'});
  expect(computeReport({...input,cat:'sajeong'},2).quote).toBeUndefined();
  const groups = new Set();
  for(let i=1;i<=28;i++){
    const r=computeReport({...input,birth:'1994-11-'+String(i).padStart(2,'0')},2);
    groups.add(r.quote!.group);
    expect(compareQuote(r.quote!)?.additional).toBeGreaterThan(0);
  }
  expect(groups.size).toBe(5);
});
