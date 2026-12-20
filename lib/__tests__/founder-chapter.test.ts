import { describe, expect, it } from 'vitest';
import { POST as twin } from '@/app/api/twin/route';
import { chartFromBirth, compute } from '../engine';
import { founderCases } from '../founder-cases';
import { founderChapter, founderTeaser } from '../founder-chapter';
import { computeReport } from '../report';
import { shortlist, threePillars, TYCOONS } from '../tycoon';

const birth = '1993-09-24';
const chart = chartFromBirth(birth,'09:20','solar',false,'안양');
const sample = { birth, time:'09:20', city:'안양', gender:'M' as const, cat:'daepyo' };

describe('닮은 사업가 · 대표 사주 7장', () => {
  it('공개 인물마다 사업 사례와 창업 전·운영 중 적용 방법이 다르다', () => {
    expect(Object.keys(founderCases).sort()).toEqual(TYCOONS.map(t=>t.en).sort());
    const examples = Object.values(founderCases);
    for (const field of ['title','career','lesson','starting','running'] as const) {
      expect(new Set(examples.map(e=>e[field])).size).toBe(TYCOONS.length);
    }
    for (const { career, lesson, starting, running } of examples) {
      expect(starting).not.toBe(running);
      for (const paragraph of [career,lesson,starting,running]) {
        expect(paragraph).toMatch(/[.?]$/);
        expect(paragraph).not.toMatch(/(undefined|NaN|반드시|성공 확률|전쟁의 소식|투자 수익률|시간당|펼쳐보기)/);
      }
    }
  });

  it('시주가 있는 안양 무신 일주도 사업가 비교에서는 두 사람 모두 여섯 글자만 쓴다', () => {
    const copy = structuredClone(chart);
    const chapter = founderChapter(chart,'running');
    const text = chapter.paragraphs.join(' ');
    expect(chapter).toEqual(founderChapter(threePillars(chart),'running'));
    expect(chart).toEqual(copy);
    expect(chapter.title).toContain('네이선 로스차일드');
    expect(text).toMatch(/공동 1위.*여섯 항목 중 5개/);
    expect(text).toMatch(/무토\(戊土\).*금\(金\).*역마살.*식상/);
    expect(text).toContain('대표님은 4자리, 상대는 3자리');
    expect(text).toContain('목(木)·화(火)');
    expect(text).toContain('목(木)·수(水)');
    expect(text).toMatch(/화\(火\).*대표님은 0개, 상대는 1개.*인성/);
    expect(text).toMatch(/직물.*송금.*인수증/);
    expect(text).not.toMatch(/전쟁|워털루|1993|안양|09:20/);
    const start = founderChapter(chart,'starting');
    expect(start.paragraphs.join(' ')).toMatch(/첫 주문.*인쇄.*배송/);
    expect(start.paragraphs).not.toContain(chapter.paragraphs.at(-1));
    expect(founderChapter(chart).paragraphs.join(' ')).toContain(start.paragraphs.at(-1));
  });

  it('지정 비교에서도 무료 7장 예고와 실제 구매 본문의 인물·질문이 같고 사례는 유료에만 들어간다', async () => {
    for (const ownerStage of ['starting','running'] as const) {
      const input = { ...sample, ownerStage, focusId:'ceo-role' };
      const request = new Request('http://localhost/api/twin', {
        method:'POST', body:JSON.stringify({...input,target:'정주영'}),
      });
      const data = await (await twin(request)).json();
      const best = data.picks.all[0];
      expect(data.picks.challenge.name).toBe('정주영');
      expect(best.name).not.toBe('정주영');
      expect(best.tied).toBe(true);
      const teaser = founderTeaser(chart,best);
      expect(data.leadership.comparison).toEqual(teaser);
      expect(Object.keys(teaser).sort()).toEqual(['question','title']);
      const chapter = computeReport(input,2).book!.chapters[6];
      expect(chapter).toEqual(founderChapter(chart,ownerStage));
      expect(chapter.title).toContain(best.name + ', ' + teaser.title);
      expect(chapter.paragraphs.join(' ')).toContain(teaser.question);
      const free = JSON.stringify([data,computeReport(input,0)]);
      const scene = founderCases[best.tycoon.en];
      expect(data.leadership.careers[best.slug]).toBe(scene.career);
      expect(data.leadership.careers[data.picks.challenge.slug]).toBe(founderCases['Chung Ju-yung'].career);
      for (const part of [scene.lesson,scene.starting,scene.running]) expect(free).not.toContain(part);
    }
  });

  it('동률·공통 신살 하나·신살 없음·낮은 일치 수를 억지로 단독 1위나 완전한 일치로 바꾸지 않는다', () => {
    const read = (y:number,m:number,d:number) => founderChapter(compute(y,m,d,null),'running').paragraphs.join(' ');
    expect(read(1950,6,11)).toContain('다섯 십성이 하나씩');
    expect(read(1950,2,19)).toContain('여섯 항목이 다 겹쳐도');
    expect(read(1952,2,3)).toContain('여섯 항목 중 2개');
    expect(read(1952,3,25)).not.toMatch(/없음|신살도|없다고/);
    const many = shortlist(compute(1950,1,1,null)).all[0];
    expect(many.rows[5].same).toBe(true);
    expect(many.rows[5].me).not.toEqual(many.rows[5].them);
    expect(read(1950,1,1)).toContain(many.matched.at(-1));
    const only = shortlist(compute(1950,1,5,null)).all[0];
    expect(only.tied).toBe(false);
    expect(read(1950,1,5)).not.toContain('공동 1위');
  });

  it('모든 인물의 지정 비교 순위와 동점 여부를 전체 명단에서 구하고 넓은 날짜 표본에서 예고와 본문을 대조한다', () => {
    const picks = TYCOONS.map(person=>shortlist(chart,person.name).challenge!);
    for (const p of picks) {
      expect(p.tied).toBe(picks.some(other=>other.name!==p.name && other.count===p.count));
      expect(p.rank).toBe(1+picks.filter(other=>other.count>p.count).length);
      const teaser = founderTeaser(chart,p);
      expect(teaser.title).toBe(founderCases[p.tycoon.en].title);
      expect(teaser.question).toMatch(/\?$/);
    }
    for (let year=1950;year<2010;year+=5) for (let month=1;month<=12;month++) {
      const c = compute(year,month,month*2,month%2===0?null:month+7);
      const pick = shortlist(c).all[0];
      const chapter = founderChapter(c,'running');
      const text = chapter.paragraphs.join(' ');
      expect(text).toContain('여섯 항목 중 '+pick.count+'개');
      expect(text).toContain(founderTeaser(c,pick).question);
      expect(text).toContain(founderCases[pick.tycoon.en].running);
      expect(text).not.toMatch(/undefined|NaN|\?\?|적아요|많어요/);
    }
  });
});
