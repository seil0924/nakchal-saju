import { describe, it, expect } from 'vitest';
import { unlinkUnpublished, getAllColumnSlugs, getColumn } from '../column';

describe('예약 칼럼 링크', () => {
  it('공개 전 칼럼으로 가는 링크는 글자만 남긴다', () => {
    const html = '<p><a href="/column/a">가</a> <a href="/column/b">나</a> <a href="/manse">다</a></p>';
    expect(unlinkUnpublished(html, new Set(['a']))).toBe('<p><a href="/column/a">가</a> 나 <a href="/manse">다</a></p>');
  });
  it('공개된 모든 칼럼 본문에 없는 칼럼으로 가는 링크가 없다', () => {
    const pub = new Set(getAllColumnSlugs());
    for (const slug of pub) {
      const html = getColumn(slug)!.html;
      for (const m of html.matchAll(/href="\/column\/([^"#?\/]+)/g)) expect(pub.has(decodeURIComponent(m[1])), slug + ' -> ' + m[1]).toBe(true);
    }
  });
});
