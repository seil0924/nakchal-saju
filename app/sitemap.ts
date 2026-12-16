import type { MetadataRoute } from 'next';
import { listPublicReviews } from '@/lib/reviews-db';
// 칼럼·상품·CEO·택일·발주처 같은 목록은 미리 뽑아 둔다 (lib/sitemap-content.ts 머리말)
import CONTENT from '@/lib/generated/sitemap-content.json';

const BASE = 'https://nakchalsaju.com';

// 수정일을 모르는 페이지는 lastModified를 생략한다. 재생성 시각을 수정일로 보내지 않는다.
// 크롤링 예산 집중 전략.
// 신생 도메인에 450개 URL을 한꺼번에 제출하니 구글이 "발견됨 - 색인 생성 안 됨"으로 252개를 방치했다.
// 자동 생성 페이지(발주처·인물·용어·지역/업종 랜딩)는 사이트맵에서 제외해
// 사람이 직접 쓴 칼럼과 핵심 상품 페이지에 크롤링을 몰아준다.
// 제외한 페이지도 살아 있고 내부 링크로 접근 가능하므로 색인에서 강제로 빠지지 않는다.
// 색인률이 회복되면 단계적으로 다시 편입한다.
// 후기가 0건인 동안 /review 는 사이트맵에서 뺀다. 빈 페이지가 색인되면
// "후기 없는 서비스"가 검색결과에 박힌다 — 첫 후기가 승인되면 자동으로 들어온다.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hasReviews = (await listPublicReviews(1)).rows.length > 0;

  // 1순위 — 전환이 일어나는 페이지
  const primary = ['', '/manse', '/fortune/today', '/fortune/zodiac', '/fortune/2027', '/calendar', '/compatibility', '/business', '/reading', '/hoesa', ...(hasReviews ? ['/review'] : []), '/column', '/full', '/pricing', '/contact', '/balju', '/ceo', '/jari', '/taekil', '/gosa', '/sajang', '/today',
    '/en/bazi', '/en/date-picker', '/en/why-charts-differ',
    '/zh/bazi', '/zh/why-charts-differ'];
  // 2순위 — 신뢰·전환 보조
  // /bokchae 는 뺐다. 결제 화면이라 noindex 인데 사이트맵에 실려 있으면 서로 모순이다.
  const secondary = ['/about', '/why', '/faq', '/samples', '/method', '/ritual', '/glossary'];
  // 3순위 — 법적 고지
  const legal = ['/terms', '/privacy', '/refund'];

  const entries: MetadataRoute.Sitemap = [
    ...primary.map(u => ({
      url: BASE + u,
      changeFrequency: 'daily' as const, priority: u === '' ? 1 : 0.9,
    })),
    // 사람이 쓴 칼럼 — 색인 최우선 대상
    ...(CONTENT as MetadataRoute.Sitemap),
    ...secondary.map(u => ({
      url: BASE + u,
      changeFrequency: 'weekly' as const, priority: 0.5,
    })),
    ...legal.map(u => ({
      url: BASE + u,
      changeFrequency: 'yearly' as const, priority: 0.2,
    })),
  ];

  // 한글 주소는 모두 퍼센트 인코딩해서 낸다(이미 인코딩된 것은 한 번 풀고 다시 묶어 이중 인코딩을 막는다).
  // /ceo/스티브잡스, /saju/갑목-일간 이 날것으로 실려 네이버 서치어드바이저가 사이트맵 전체를 오류로 돌려보냈다(2026-10-27).
  return entries.map(e => ({ ...e, url: encodeURI(decodeURI(e.url)) }));
}
