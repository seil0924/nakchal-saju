import { describe, expect, it } from 'vitest';
import { chartFromBirth } from '../engine';
import { chartFromInput } from '../preview';
import { birthPlace, KOREAN_CITIES } from '../korea-city';
import { ownerCycle } from '../owner-cycle';
import { manseView } from '../manse-view';
import { computeReport } from '../report';
import { POST } from '@/app/api/card/route';

const card = (body: unknown) => POST(new Request('http://localhost/api/card', { method: 'POST', body: JSON.stringify(body) }));
const day = '2026-12-12';

describe('개인 대운과 사업 흐름', () => {
  it('익산 경도와 직전 절입으로 계산한 역행 대운을 홈, 만세력, 리포트에서 일치시킨다', async () => {
    const v = { birth: '1993-09-24', time: '09:15', cal: 'solar', leap: false, city: '익산', gender: 'M' } as const;
    const x = await (await card(v)).json();
    expect(x.insights.pillars).toEqual(['癸酉', '辛酉', '戊申', '丙辰']);
    expect(x.insights.counts).toEqual([0, 1, 2, 4, 1]);
    const chart = chartFromBirth(v.birth, v.time, v.cal, v.leap, v.city);
    const { cycle, years, timeNote } = ownerCycle(v, chart, day);
    expect(timeNote).toContain('08:43');
    expect(cycle).toMatchObject({ forward: false, span: '5년 6개월', index: 2 });
    expect(cycle!.blocks.slice(0, 5).map(b => [b.from.y, b.from.m, b.ganjiKo])).toEqual([
      [1999, 3, '경신'], [2009, 3, '기미'], [2019, 3, '무오'], [2029, 3, '정사'], [2039, 3, '병진'],
    ]);
    expect(years[5]).toMatchObject({ year: 2031, star: '상관', branchStar: '편재' });
    expect(years[6]).toMatchObject({ year: 2032, star: '편재', branchStar: '정재' });
    expect(years[7]).toMatchObject({ year: 2033, star: '정재' });
    expect(manseView({ ...v, place: birthPlace(v.city) })?.daeun?.start).toEqual(cycle!.blocks[0].from);
    for (const level of [0, 2]) {
      const report = computeReport({ ...v, cat: 'daepyo' }, level);
      expect(report.rhythm).toEqual(x.rhythm);
    }
    expect(computeReport({ ...v, cat: 'daeun', legal: '2005-02-01' }, 0).rhythm).toBeUndefined();
  });
  it('성별이나 생시가 없을 때 입력하지 않은 정보를 추정해 확정하지 않는다', () => {
    const v = { birth: '1990-01-01' };
    const c = chartFromBirth(v.birth, null);
    expect(ownerCycle(v, c, day).cycle).toBeNull();
    const a = ownerCycle({ ...v, gender: 'F' }, c, day);
    const b = ownerCycle({ ...v, gender: 'M' }, c, day);
    expect(a.cycle?.estimated).toBe(true);
    expect(a.cycle?.forward).not.toBe(b.cycle?.forward);
    expect(ownerCycle(v, c, '2026-01-01').years[0].year).toBe(2025);
  });
  it('80년 표의 마지막 대운이 끝나면 현재로 표시하지 않는다', () => {
    const v = { birth: '1903-05-06', gender: 'M' } as const;
    expect(ownerCycle(v, chartFromBirth(v.birth, null), day).cycle).toMatchObject({ finished: true, index: -1 });
  });
  it('시주 경계에서 도시를 바꾸면 미리보기와 본문이 함께 바뀐다', () => {
    const hours = new Set();
    for (const city of Object.keys(KOREAN_CITIES)) {
      const core = chartFromBirth('2000-09-19', '09:30', 'solar', false, city);
      const preview = chartFromInput('2000-09-19', '09:30', 'solar', false, city);
      expect(core).toMatchObject(preview!);
      hours.add(core.hZhi);
    }
    expect(hours.size).toBe(2);
  });
  it('선택지에 없는 도시와 성별은 받지 않는다', async () => {
    for (const extra of [{ city: 'constructor' }, { gender: 'X' }, { city: '지정하지 않은 도시' }]) {
      expect((await card({ birth: '1984-12-01', ...extra })).status).toBe(400);
    }
  });
});
