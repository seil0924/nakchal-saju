import {it,expect} from 'vitest';
import {chartFromBirth} from '../engine';
import {bridgeFor,pastMonths} from '../concern-bridge';
import {ownerConcerns} from '../owner-concern';
import {comparisonMonths} from '../concern-months';
import {decisionMonths} from '../decision-months';
import {ownerCycle} from '../owner-cycle';
import {ownerConsult} from '../owner-consult';

it('열 일간과 일곱 질문에서 지난 절기와 다음 절기는 같은 월간을 비교한다',()=>{
  const scenes=new Set<string>();
  for(const today of ['2026-12-28','2027-01-01','2027-02-03','2027-02-04','2028-02-29']){
    for(let d=10;d<20;d++){
      const chart=chartFromBirth('1974-05-'+d,null);
      const history=pastMonths(chart,today);
      const months=decisionMonths(chart,today);
      expect(history.length).toBeGreaterThanOrEqual(10);
      expect(history.every(m=>m.to<today)).toBe(true);
      for(const {id} of ownerConcerns){
        const upcoming=comparisonMonths(chart,today,id);
        const [first,second]=upcoming;
        const previous=history.find(m=>m.star===first.star)!;
        expect(previous.name[0]).toBe(first.name[0]);
        expect(first.from>today && first.from<second.from).toBe(true);
        expect(months).toContainEqual(first);
        const a=bridgeFor(history,upcoming,id,'식신','running')!;
        const b=bridgeFor(history,upcoming,id,'식신','starting')!;
        scenes.add(a.preview.ask);scenes.add(b.preview.ask);
        expect(a.preview.echo).toContain(first.star);
        expect(a.reply[0]).not.toEqual(b.reply[0]);
        expect(a.reply[1]).toContain(previous.name);
        expect(a.reply[1]).toContain(first.name);
        expect(JSON.stringify(a)).not.toMatch(/undefined|NaN/);
      }
    }
  }
  expect(scenes.size).toBe(28);
},20000);

it('같은 일주라도 월지가 다르면 반복해서 살필 습관도 달라진다',()=>{
  const today='2026-12-28';
  const rows=['1993-09-24','1993-11-23'].map(birth=>{
    const c=chartFromBirth(birth,null);
    const cycle=ownerCycle({birth},c,today);
    return ownerConsult(c,cycle,today,'running','contracts',true);
  });
  expect(rows[0].current.bridge?.order).toContain('수금의 정재가 서명의 정관보다 먼저');
  expect(rows[0].current.dates.map(m=>m.from)).toEqual(['2027-03-06','2027-05-06']);
  expect(rows[0].current.dates).toEqual(rows[1].current.dates);
  expect(rows[0].reply![2]).not.toEqual(rows[1].reply![2]);
});
