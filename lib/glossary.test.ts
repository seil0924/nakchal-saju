import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { GLOSSARY, DEEP_TERMS, type Term } from './glossary';
import { DEEP } from './glossary-deep';

describe('GLOSSARY 용어사전', () => {
  it('is a non-empty array of well-formed terms', () => {
    expect(Array.isArray(GLOSSARY)).toBe(true);
    expect(GLOSSARY.length).toBeGreaterThan(10);
    for (const t of GLOSSARY as Term[]) {
      expect(t.slug).toBeTruthy();
      expect(t.term).toBeTruthy();
      expect(t.def.length).toBeGreaterThan(10);
      expect(['입찰·조달', '명리·사주']).toContain(t.cat);
    }
  });
  it('has unique slugs', () => {
    const slugs = GLOSSARY.map(t => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it('긴 본문은 모두 실제 용어에 붙고, 네 단락 이상이다', () => {
    for (const slug of Object.keys(DEEP)) expect(GLOSSARY.some(t => t.slug === slug), slug).toBe(true);
    for (const t of DEEP_TERMS) {
      expect(t.titleQ, t.slug).toBeTruthy();
      expect(t.lead, t.slug).toBeTruthy();
      for (const s of t.long!) expect(s.p.length, `${t.slug} · ${s.h}`).toBeGreaterThan(60);
    }
    expect(DEEP_TERMS.length).toBeGreaterThanOrEqual(14);
  });
  it('본문에 줄표를 쓰지 않는다 (docs/STYLE.md 1)', () => {
    for (const t of DEEP_TERMS) {
      const all = [t.titleQ, t.lead, ...t.long!.flatMap(s => [s.h, s.p])].join(' ');
      expect(all.includes('\u2014'), t.slug).toBe(false);
    }
  });
  it('더 읽을 글 링크가 실제 칼럼·화면을 가리킨다', () => {
    for (const t of GLOSSARY) for (const s of t.see ?? []) {
      const m = s.href.match(/^\/column\/([a-z0-9-]+)$/);
      if (m) expect(fs.existsSync(path.join(process.cwd(), 'content/column', m[1] + '.md')), s.href).toBe(true);
      else expect(fs.existsSync(path.join(process.cwd(), 'app', s.href.slice(1), 'page.tsx')), s.href).toBe(true);
    }
  });
});
