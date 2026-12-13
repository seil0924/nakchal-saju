// lib/generated/sitemap-content.json 이 지금 목록과 같은지 본다 (lib/sitemap-content.ts 머리말).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contentEntries } from '@/lib/sitemap-content';

const FILE = path.join(process.cwd(), 'lib/generated/sitemap-content.json');

describe('사이트맵 목록 파일', () => {
  it('미리 뽑은 목록이 지금 코드와 같다', () => {
    const now = JSON.parse(JSON.stringify(contentEntries('https://nakchalsaju.com')));
    if (process.env.SITEMAP_WRITE) fs.writeFileSync(FILE, JSON.stringify(now) + '\n');
    expect(JSON.parse(fs.readFileSync(FILE, 'utf8'))).toEqual(now);
  });
});
