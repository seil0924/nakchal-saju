import { describe, expect, it, vi } from 'vitest';
import { generateMetadata } from '../../app/product/[slug]/page';
import { PRODUCT_PAGES } from '../product-pages';
import { CAT_INFO } from '../report-categories';

vi.mock('../../app/product/[slug]/Preview', () => ({ default: () => null }));
vi.mock('../../app/_components/SiteTop', () => ({ default: () => null }));

describe('상품 검색·공유 정보', () => {
  it.each(PRODUCT_PAGES)('$slug 공유 카드가 해당 상품을 설명한다', p => {
    const meta = generateMetadata({ params: { slug: p.slug } });
    expect(meta.openGraph).toMatchObject({ title: meta.title, description: meta.description, url: `https://nakchalsaju.com/product/${p.slug}` });
    expect(meta.twitter).toMatchObject({ title: meta.title, description: meta.description });
    const cards = meta.openGraph?.images as { url: string }[];
    expect(new URL(cards[0].url, 'https://nakchalsaju.com').searchParams.get('t')).toBe(CAT_INFO[p.key].name);
    for (const alias of p.old ?? []) {
      expect(generateMetadata({ params: { slug: alias } }).alternates?.canonical).toBe(`/product/${p.slug}`);
    }
  });
});
