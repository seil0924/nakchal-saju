import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { isPublicPath, COLUMN_MERGED, middleware } from '../../middleware';
import fs from 'node:fs';
import path from 'node:path';

describe('상품의 이전 주소', () => {
  it.each([
    ['beopin', 'daeun'],
    ['dongup', 'gunghap'],
    ['sajeong', 'taekil'],
    ['ijeon', 'jari'],
  ])('/product/%s 요청에 목적지 Location 헤더를 보낸다', async (oldSlug, slug) => {
    const response = await middleware(new NextRequest(`https://nakchalsaju.com/product/${oldSlug}?utm_source=blog`));
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(`https://nakchalsaju.com/product/${slug}?utm_source=blog`);
    const canonical = await middleware(new NextRequest(`https://nakchalsaju.com/product/${slug}`));
    expect(canonical.headers.get('location')).toBeNull();
  });
});

describe('isPublicPath — 로그인 게이트 판정', () => {
  it('공개 경로는 true (랜딩·로그인·무료 리딩·세일즈 입구)', () => {
    for (const p of ['/', '/vault', '/login', '/reading', '/pricing', '/terms', '/privacy', '/ceo', '/balju'])
      expect(isPublicPath(p)).toBe(true);
  });
  it('보호 경로는 false (계정·관리자)', () => {
    // '/full' 은 여기 있었는데 빼냈다. 리포트 본문이 아니라 그것을 파는 랜딩이라 막을 이유가 없다.
    for (const p of ['/mypage', '/admin'])
      expect(isPublicPath(p)).toBe(false);
  });
  it('정적 파일(확장자 포함)은 게이트 제외', () => {
    for (const p of ['/hero.mp4', '/img/a.jpg', '/icon.svg', '/llms.txt'])
      expect(isPublicPath(p)).toBe(true);
  });
  it('공개 프리픽스(/api /auth /product/ /why/ /balju/ /report/)', () => {
    expect(isPublicPath('/api/report')).toBe(true);
    expect(isPublicPath('/auth/callback')).toBe(true);
    expect(isPublicPath('/product/balju')).toBe(true);
    expect(isPublicPath('/why/haha')).toBe(true);
    expect(isPublicPath('/balju/한국도로공사')).toBe(true);
    expect(isPublicPath('/report/abc123')).toBe(true); // 결과 공유 링크 — 비소유자는 무료 티저만(API 게이팅)
  });
});

// 사이트맵에 넣어 놓고 로그인으로 튕기는 페이지가 있으면 구글은 색인을 못 한다.
// /login 이 robots.txt 로 막혀 있어 리다이렉트 끝이 막다른 길이 되고,
// 검색 콘솔은 그걸 "robots.txt 에 의해 차단됨" 이라고 보고한다 — /jari 와 /en/bazi 가 실제로 그랬다.
// 사이트맵과 게이트가 어긋나는 순간 여기서 깨지게 해 둔다.
describe('사이트맵에 올린 곳은 모두 열려 있어야 한다', () => {
  it('제출한 URL 중 로그인으로 튕기는 것이 없다', async () => {
    const { default: sitemap } = await import('../../app/sitemap');
    const blocked = (await sitemap())
      .map(e => new URL(e.url).pathname)
      .filter(p => !isPublicPath(p));
    expect(blocked).toEqual([]);
  }, 30_000);   // 사이트맵이 발주처 겹침(lib/balju-index)을 계산해서 처음 부를 때 몇 초 걸린다
  // 한글을 날것으로 실으면 네이버 서치어드바이저가 사이트맵 전체를 오류로 돌려보낸다(2026-10-27, /ceo/스티브잡스).
  it('주소는 모두 퍼센트 인코딩된 ASCII 다', async () => {
    const { default: sitemap } = await import('../../app/sitemap');
    const raw = (await sitemap()).map(e => e.url).filter(u => /[^\x21-\x7e]/.test(u));
    expect(raw).toEqual([]);
  }, 30_000);
});

describe('나중에 붙일 자리', () => {
  it('영어 페이지는 통째로 공개다', () => {
    for (const p of ['/en/bazi', '/en/date-picker', '/en/anything'])
      expect(isPublicPath(p)).toBe(true);
  });

  it('자리 사주도 열려 있다', () => {
    expect(isPublicPath('/jari')).toBe(true);
    expect(isPublicPath('/full')).toBe(true);   // 세일즈 랜딩
  });

  it('보호해야 할 곳은 그대로 막혀 있다', () => {
    for (const p of ['/vault/private', '/mypage', '/admin', '/admin/views'])
      expect(isPublicPath(p)).toBe(false);
  });
});

describe('COLUMN_MERGED — 합쳐진 칼럼 301', () => {
  it('보내는 곳은 실제로 존재하는 칼럼 파일이다', () => {
    // 목적지가 없으면 301 이 404 로 떨어진다. 지운 글의 주소가 죽는 것보다 나쁘다.
    const dir = path.join(process.cwd(), 'content', 'column');
    for (const to of Object.values(COLUMN_MERGED))
      expect(fs.existsSync(path.join(dir, `${to}.md`)), `${to}.md 없음`).toBe(true);
  });
  it('출발지는 파일이 남아 있으면 안 된다', () => {
    // 파일이 남아 있으면 페이지가 그대로 살아나서 리다이렉트가 안 걸린다 — 중복이 그대로다.
    const dir = path.join(process.cwd(), 'content', 'column');
    for (const from of Object.keys(COLUMN_MERGED))
      expect(fs.existsSync(path.join(dir, `${from}.md`)), `${from}.md 가 아직 있다`).toBe(false);
  });
  it('목적지가 다시 출발지이면 안 된다(리다이렉트 사슬)', () => {
    for (const to of Object.values(COLUMN_MERGED)) expect(COLUMN_MERGED[to]).toBeUndefined();
  });
});
