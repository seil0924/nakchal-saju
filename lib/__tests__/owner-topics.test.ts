import { expect, it } from 'vitest';
import { ownerTopics, topicHref } from '../owner-topics';
import { firstReadingSection } from '../reading-focus';
import { computeReport } from '../report';

it.each(ownerTopics.map(([key, title]) => ({ key, title })))('$title 예시에서 고른 질문, 무료 발췌와 구매 후 첫 장이 일치한다', ({ key }) => {
  const url = new URL(topicHref(key), 'https://example.org');
  expect(url.pathname).toBe('/reading');
  expect([...url.searchParams.keys()].sort()).toEqual(['cat', 'q']);
  const cat = url.searchParams.get('cat')!;
  const focusId = url.searchParams.get('q')!;
  for (const birth of ['1980-05-10', '1993-09-24', '1994-11-11']) {
    const free = computeReport({ birth, cat, focusId }, 0, 2026);
    expect(free.focus?.id).toBe(focusId);
    expect(free.focus?.open).toBe(false);
    const preview = free.purchasePreview!;
    expect(preview.sectionMk).toBe(free.focus?.mk);
    expect(preview.next.length).toBeGreaterThan(0);
    expect(free.sections.find(s => s.mk === preview.sectionMk)?.html).toBeFalsy();
    const bought = computeReport({ birth, cat, focus: free.focus! }, 2, 2026);
    expect(bought.purchasePreview).toBeNull();
    expect(bought.focus?.open).toBe(true);
    const first = bought.sections[firstReadingSection(bought.sections, bought.focus)];
    expect(first.mk).toBe(preview.sectionMk);
    expect(first.html).toContain(preview.excerpt);
  }
});
