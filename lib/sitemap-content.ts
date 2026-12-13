// 사이트맵 가운데 코드·칼럼 파일로 정해지는 목록(칼럼·상품·CEO·택일·일간·발주처·용어·고민·개념)으로 정해지는 부분.
// app/sitemap.ts 는 이걸 직접 부르지 않고 미리 뽑은 lib/generated/sitemap-content.json 을 읽는다.
// 왜: 사이트맵 경로가 이 목록들의 본문 생성기까지 통째로 한 번 더 묶어서 Cloudflare 무료 워커
// (압축 3MB)를 넘긴다 (2026-12-13). 목록을 바꿔 lib/__tests__/sitemap-content.test.ts 가 실패하면
//   SITEMAP_WRITE=1 npx vitest run lib/__tests__/sitemap-content.test.ts
// 로 다시 뽑는다.
import type { MetadataRoute } from 'next';
import { getAllColumns } from '@/lib/column';
import { PAINS } from '@/lib/pains';
import { PRODUCT_PAGES } from '@/lib/product-pages';
import { CONCEPTS } from '@/lib/seo-concepts';
import { DEEP_TERMS } from '@/lib/glossary';
import { TYCOONS, tycoonSlug } from '@/lib/tycoon';
import { TAEKIL } from '@/lib/taekil';
import { TAEKIL_YEARS } from '@/lib/taekil-year';
import { ILGAN } from '@/lib/ilgan';
import { SAEUN_YEARS } from '@/lib/saeun-ilgan';
import { clientSlug } from '@/lib/clients';
import { indexableBalju } from '@/lib/balju-index';

export function contentEntries(BASE: string): MetadataRoute.Sitemap {
  return [
    // 사람이 쓴 칼럼 — 색인 최우선 대상. 칼럼 .md 를 더하거나 날짜를 바꾸면 다시 뽑는다
    ...getAllColumns().map(p => ({
      url: `${BASE}/column/${p.slug}`,
      ...(p.updated || p.date ? { lastModified: p.updated || p.date } : {}),
      changeFrequency: 'monthly' as const, priority: 0.8,
    })),
    ...PRODUCT_PAGES.map(p => ({
      url: `${BASE}/product/${p.slug}`,
      changeFrequency: 'weekly' as const, priority: 0.9,
    })),
    // 닮은 CEO 상세 100장. 자동생성이라며 사이트맵에서 빼 뒀는데, 실측해 보니 이 페이지들의 CTR 이
    // 사이트에서 가장 높다(용어사전 0.3% 대 CEO 75%). 진입점이 없어 구글이 몇 장밖에 못 찾고 있었다.
    ...TYCOONS.map(t => ({
      // 한글 주소는 퍼센트 인코딩해야 한다. 날것으로 실었더니 네이버 서치어드바이저가 사이트맵 전체를 오류로 돌려보냈다(2026-10-27).
      url: `${BASE}/ceo/${encodeURIComponent(tycoonSlug(t.name))}`,
      changeFrequency: 'monthly' as const, priority: 0.7,
    })),
    // 택일 랜딩. 구매 의도가 실린 검색어(개업일·법인설립일·계약일)로 들어오는 자리라
    // 자동 생성이어도 우선순위를 낮게 두지 않는다. 용어사전을 낮춘 것과 같은 기준이다.
    ...TAEKIL.map(t => ({
      url: `${BASE}/taekil/${encodeURIComponent(t.slug)}`,
      changeFrequency: 'weekly' as const, priority: 0.8,
    })),
    // 택일 연도판(/taekil/계약일/2027). 다음 해 표는 가을부터 찾는다 — 해외 택일 사이트들도 10월에 이미 다음 해 장을 깔아 둔다.
    ...TAEKIL.flatMap(t => TAEKIL_YEARS.map(y => ({
      url: `${BASE}/taekil/${encodeURIComponent(t.slug)}/${y}`,
      changeFrequency: 'monthly' as const, priority: 0.7,
    }))),
    // 일간별 오늘의 투찰 운세(매일 바뀜)와 일간별 그해 사업운(2026-10-28). 사업운은 12~2월 검색 전에 색인되도록 미리 싣는다.
    ...ILGAN.map(x => ({
      url: `${BASE}/today/${encodeURIComponent(x.slug)}`,
      changeFrequency: 'daily' as const, priority: 0.8,
    })),
    ...SAEUN_YEARS.flatMap(y => [{ url: `${BASE}/saeobunse/${y}`, changeFrequency: 'monthly' as const, priority: 0.7 },
      ...ILGAN.map(x => ({ url: `${BASE}/saeobunse/${y}/${encodeURIComponent(x.slug)}`, changeFrequency: 'monthly' as const, priority: 0.8 }))]),
    // 핵심 발주처 상세. 공고 보는 곳·본사·주요 발주를 출처로 확인했고, 이웃 페이지와 겹침이 65% 미만인 곳만(lib/balju-index).
    // 같은 분야·같은 설립일 기관(발전 5사 등)은 문장이 78% 겹쳐 얇은 페이지로 읽히므로 계속 뺀다.
    ...indexableBalju().map(c => ({
      url: `${BASE}/balju/${clientSlug(c.name)}`,
      changeFrequency: 'monthly' as const, priority: 0.7,
    })),
    // 용어사전 가운데 본문을 길게 쓴 것만(2026-12-11). 사이트맵에 없어도 관재수·관급공사·발주처는 노출 수백 회가 잡혔다.
    // 두 문장짜리 용어는 계속 뺀다. 얇은 페이지를 한꺼번에 내밀었다가 색인이 막힌 적이 있다.
    ...DEEP_TERMS.map(t => ({
      url: `${BASE}/glossary/${encodeURIComponent(t.slug)}`,
      changeFrequency: 'monthly' as const, priority: 0.7,
    })),
    ...PAINS.map(p => ({
      url: `${BASE}/why/${p.slug}`,
      changeFrequency: 'monthly' as const, priority: 0.6,
    })),
    ...CONCEPTS.map(c => ({
      url: `${BASE}/saju/${c.slug}`,
      changeFrequency: 'monthly' as const, priority: 0.6,
    })),
  ];
}
