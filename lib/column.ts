// lib/column.ts — 자체 칼럼(블로그) 콘텐츠 로더
// content/column/*.md 파일을 한국 시각에 맞춰 목록·본문으로 제공합니다.
// frontmatter(제목·요약·날짜·태그)는 gray-matter, 본문은 marked로 HTML 변환.
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import { COLUMN_ENRICHMENTS } from './column-enrichment';
import { boldToStrong } from './md-bold';

const COLUMN_DIR = path.join(process.cwd(), 'content', 'column');

export type ColumnFaq = { q: string; a: string };
export type ColumnMeta = {
  slug: string;
  title: string;
  description: string;    // 검색·미리보기 요약 (150자 이내 권장)
  date: string;           // 'YYYY-MM-DD'
  publishedAt: string;    // ISO 8601, 한국 시간 기준
  updated?: string;       // 실제 내용 수정일. 없으면 발행일을 사용한다.
  tags: string[];
  cover?: string;         // 대표 이미지 경로 (선택)
  readingMin: number;     // 예상 읽는 시간(분)
  faq?: ColumnFaq[];      // (선택) FAQPage 구조화데이터 + 본문 하단 노출용
};

// frontmatter faq: [{ q, a }] 파싱 — 구조화데이터/GEO용. 형식 어긋난 항목은 버림.
function parseFaq(v: unknown): ColumnFaq[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const items = v
    .map((f) => (f && typeof f === 'object' ? (f as Record<string, unknown>) : {}))
    .map((f) => ({ q: String(f.q ?? '').trim(), a: String(f.a ?? '').trim() }))
    .filter((f) => f.q && f.a);
  return items.length ? items : undefined;
}
export type ColumnPost = ColumnMeta & { html: string };

// 한국어 기준 분당 약 500자로 읽는 시간 추정
function estimateReadingMin(raw: string): number {
  const chars = raw.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / 500));
}

function readFileNames(): string[] {
  if (!fs.existsSync(COLUMN_DIR)) return [];
  return fs.readdirSync(COLUMN_DIR).filter(f => f.endsWith('.md'));
}

// 프로덕션의 원고는 배포 단위로 불변이다. 파일 읽기만 재사용하고 공개 여부는 매 요청마다 판단한다.
const rawPosts = new Map<string, ReturnType<typeof readPost>>();
function readPost(file: string) {
  return matter(fs.readFileSync(path.join(COLUMN_DIR, file), 'utf8'));
}

function publishTime(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?$/.test(date)) return '';
  const iso = date.slice(0, 10) + 'T' + (date.slice(11) || '00:00') + ':00+09:00';
  return Date.parse(iso) <= Date.now() ? iso : '';
}

function parseFile(file: string): { meta: ColumnMeta; body: string } | null {
  const slug = file.replace(/\.md$/, '');
  const post = rawPosts.get(file) ?? readPost(file);
  if (process.env.NODE_ENV === 'production') rawPosts.set(file, post);
  const { data, content } = post;
  if (data.draft === true) return null;                         // 초안 숨김
  const rawDate = String(data.date ?? '');
  // 예약발행: 지정 시각(KST)이 아직 안 됐으면 비공개
  const publishedAt = publishTime(rawDate);
  if (!publishedAt) return null;
  const date = rawDate.slice(0, 10);   // 표시·sitemap용 날짜(시간 제외)
  const enrichment = COLUMN_ENRICHMENTS[slug];
  const enrichedContent = enrichment ? `${content}${enrichment.body}` : content;
  const meta: ColumnMeta = {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ''),
    date, publishedAt,
    updated: typeof data.updated === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.updated) && publishTime(data.updated) ? data.updated : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    cover: data.cover ? String(data.cover) : undefined,
    readingMin: estimateReadingMin(enrichedContent),
    faq: [...(parseFaq(data.faq) ?? []), ...(enrichment?.faq ?? [])],
  };
  return { meta, body: enrichedContent };
}

// 각 요청에서 본문·관련 글·RSS가 같은 목록을 여러 번 사용한다.
// 예약 시각과 같은 분 단위까지만 재사용한다. 개발 중에는 원고 변경을 바로 반영한다.
let publication: {minute: number; posts: ColumnMeta[]} | undefined;

export function getAllColumns(): ColumnMeta[] {
  const minute = Math.floor(Date.now()/60000);
  if (publication?.minute === minute) return publication.posts;
  const posts = readFileNames()
    .map(parseFile)
    .filter((x): x is { meta: ColumnMeta; body: string } => x !== null)
    .map(x => x.meta)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
  if(process.env.NODE_ENV === 'production') publication={minute,posts};
  return posts;
}

export function getAllColumnSlugs(): string[] {
  return getAllColumns().map(p => p.slug);
}

// 아직 공개 전인 예약 칼럼으로 가는 링크는 글자만 남긴다. 링크를 그대로 두면 공개일까지 404 가 되고,
// 검색엔진이 그 주소를 '찾을 수 없음'으로 적는다(2026-12-10 운영 링크 점검에서 6건). 공개되면 다음 요청부터 링크가 살아난다.
export function unlinkUnpublished(html: string, published: Set<string>): string {
  return html.replace(/<a href="\/column\/([^"#?\/]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/g,(m, slug: string, text: string) => {
    let s = slug; try { s = decodeURIComponent(slug); } catch { /* 그대로 */ }
    return published.has(s) ? m : text;
  });
}

// 본문: slug로 단건 조회 + HTML 변환
export function getColumn(slug: string): ColumnPost | null {
  const file = `${slug}.md`;
  if (!readFileNames().includes(file)) return null;
  const parsed = parseFile(file);
  if (!parsed) return null;
  const html = (marked.parse(boldToStrong(parsed.body), { async: false }) as string)
    .replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, table =>
      `<div class="column-table-wrap"><span class="column-table-hint">표를 좌우로 밀어 전체 내용을 확인하세요.</span><div class="column-table-scroll" role="region" aria-label="본문 표 · 좌우로 스크롤" tabindex="0">${table}</div></div>`);
  return { ...parsed.meta, html: unlinkUnpublished(html, new Set(getAllColumnSlugs())) };
}
