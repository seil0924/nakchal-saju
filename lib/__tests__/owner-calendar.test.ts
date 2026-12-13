import { expect, it } from 'vitest';
import { chartFromBirth } from '../engine';
import { ownerCycle } from '../owner-cycle';
import { calendarTopics, topicYears, yearView } from '../owner-calendar';

const testInput = { birth:'1993-09-24', city:'안양', time:'09:20', gender:'M' as const };
const chart = chartFromBirth(testInput.birth, testInput.time, 'solar', false, testInput.city);
const result = ownerCycle(testInput, chart, '2026-12-13');
it('일간과 연도별 천간·지지 본기에 따라 확인할 시기를 좁힌다', () => {
  expect(result.timeNote).toContain('08:48');
  expect(topicYears(result.years, '금전운').map(y => y.year)).toEqual([2031,2032,2033]);
  expect(yearView(result,result.years[5],'금전운').basis).toBe('지지 본기 편재');
  expect(yearView(result,result.years[6],'금전운').basis).toBe('천간 편재 · 지지 본기 정재');
  expect(yearView(result,result.years[3],'금전운').change?.ganjiKo).toBe('정사');
});
it('네 관점에서 근거가 있는 해만 표시하고 같은 십성이 겹치면 질문을 반복하지 않는다', () => {
  const stars = new Set();
  for(let d=1;d<=10;d++){
    const birth = '1987-06-'+String(d).padStart(2,'0');
    const r = ownerCycle({birth},chartFromBirth(birth,null),'2026-01-07');
    expect(r.years[0].year).toBe(2025);
    for(const y of r.years){
      stars.add(y.star);
      const visible = calendarTopics.filter(t=>yearView(r,y,t).basis);
      expect(visible.length).toBeGreaterThan(0);
      expect(visible.length).toBeLessThanOrEqual(2);
      const answers = calendarTopics.map(t => yearView(r, y, t));
      expect(answers.map(v => v.emphasis.topic)).toEqual(calendarTopics);
      expect(new Set(answers.map(v => v.emphasis.question)).size).toBe(4);
      const v=yearView(r,y,visible[0]);
      expect(v.emphasis.topic).toBe(visible[0]);
      expect(v.change).toBeUndefined();
      expect(Boolean(v.other)).toBe(y.star!==y.branchStar);
    }
  }
  expect(stars.size).toBe(10);
});
it('1월에 바뀌는 대운은 직전 입춘 연도에서 표시한다',()=>{
  const b = result.cycle!.blocks[0];
  const r={ ...result, cycle:{...result.cycle!, blocks:[{ ...b,from:{...b.from,y:2028,m:1} }]} };
  expect(yearView(r,r.years[1],'사업운').change?.from.m).toBe(1);
  expect(yearView(r,r.years[2],'사업운').change).toBeUndefined();
});
