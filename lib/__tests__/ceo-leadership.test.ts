import { describe, expect, it } from 'vitest';
import { POST } from '../../app/api/twin/route';
import { POST as compare } from '../../app/api/biz-check/route';
import { computeReport } from '../report';
import { CEO_ROLE_FOCUS, ENTRY_QUESTIONS, firstReadingSection } from '../reading-focus';
import type { CeoRoleIntro } from '../interpretation-copy';

describe('CEO 결과에서 대표 사주로 이어지는 성향', () => {
  it.each([
    { birth: '1980-05-15', cal: 'solar', leap: false },
    { birth: '1980-05-15', cal: 'lunar', leap: false },
    { birth: '1979-06-01', cal: 'lunar', leap: true },
  ] as const)('달력 구분이 같은 대표 사주의 무료 풀이와 일치한다: %j', async input => {
    const response = await POST(new Request('http://localhost/api/twin', {
      method: 'POST', body: JSON.stringify(input),
    }));
    expect(response.status).toBe(200);
    const data = await response.json();
    const report = computeReport({ ...input, time: null, cat: 'daepyo' }, 0);
    const free = report.sections.filter(section => section.free).map(section => section.html).join('');
    expect(data.leadership.themes.length).toBeGreaterThan(0);
    for (const theme of data.leadership.themes) {
      expect(free).toContain(theme.label);
      expect(free).toContain(theme.strength);
      expect(Object.keys(theme).sort()).toEqual(['label', 'strength']);
    }
    expect(data.leadership.mixed).toBe(data.leadership.themes.length > 1);
    expect(report.sections.filter(section => !section.free).every(section => !section.html)).toBe(true);
  });
  it.each(['1968-05-15', '1971-07-16', '1980-05-15'])('두 CEO 입구의 무료 장면과 보관함에서 여는 유료 답이 이어진다 (%s)', async birth => {
    const input = { birth, cat: 'daepyo', focusId: CEO_ROLE_FOCUS };
    const req = () => new Request('http://localhost', { method: 'POST', body: JSON.stringify({ birth, tycoon: '엔초 페라리' }) });
    const twin = await (await POST(req())).json();
    const person = await (await compare(req())).json();
    const intro = twin.leadership.delegation as CeoRoleIntro;
    expect(person.delegation).toEqual(intro);
    expect(intro.scenes.map(s => s.label)).toEqual(twin.leadership.themes.map((t: { label: string }) => t.label));
    const free = computeReport(input, 0);
    const target = ENTRY_QUESTIONS[CEO_ROLE_FOCUS];
    expect(free.focus).toEqual({ id: CEO_ROLE_FOCUS, ...target, open: false });
    expect(free.purchasePreview).toMatchObject({ question: target.question, sectionMk: target.mk, reason: intro.basis });
    expect(free.sections.find(s => s.mk === target.mk)?.html).toBe('');
    const restored = computeReport({ birth, cat: 'daepyo', focus: free.focus }, 2);
    expect(restored.focus).toEqual({ ...free.focus, open: true });
    expect(restored.purchasePreview).toBeNull();
    const chapter = restored.sections[firstReadingSection(restored.sections, restored.focus)];
    expect(chapter.mk).toBe(target.mk);
    expect(chapter.html).toContain(free.purchasePreview!.excerpt);
    for (const scene of intro.scenes) expect(chapter.html).toContain(scene.label + ' · 직접 맡을 일');
    const handoff = chapter.html.match(/<h3>담당자에게 넘길 때<\/h3><p>([^<]+)<\/p>/)?.[1];
    expect(handoff).toBeTruthy();
    for (const response of [twin, person, free]) expect(JSON.stringify(response)).not.toContain(handoff!);
    expect(chapter.html).toContain('대표님이 다시 나설 때');
  });
  it('기존 CEO 질문의 미리보기와 구매한 장은 그대로 열린다', () => {
    const input = { birth: '1968-05-15', cat: 'daepyo', focusId: 'ceo' };
    const free = computeReport(input, 0);
    expect(free.purchasePreview?.sectionMk).toBe('決');
    const old = computeReport({ ...input, focus: free.focus }, 2);
    expect(old.sections[firstReadingSection(old.sections, old.focus)].mk).toBe('方');
    expect(old.focus?.question).toBe(ENTRY_QUESTIONS.ceo.question);
  });
});
