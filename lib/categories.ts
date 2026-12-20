import { CAT_INFO } from './report-categories';
import { PRODUCT_PAGES } from './product-pages';
import { PRODUCT_GUIDES } from './product-guide';
// lib/categories.ts — 오행 색 시스템 + 상품 세일즈 페이지 데이터
// 각 카테고리에 전통 오방색을 입혀 '남색 일변도'를 없애고 정체성을 준다.

export type Ohaeng = { el: string; acc: string };
// 밝은 강조색(어두운 배경 위) — 오방색
export const OHAENG: Record<string, Ohaeng> = {
  mok:  { el: '木', acc: '#46a07d' }, // 청록: 상생·관계·자람
  hwa:  { el: '火', acc: '#d15c4a' }, // 인주: 사람·열기
  to:   { el: '土', acc: '#cfa64e' }, // 황금: 기반·회사
  geum: { el: '金', acc: '#b9b0a0' }, // 백은: 결단·결실
  su:   { el: '水', acc: '#3f8f80' }, // 먹빛 청: 흐름·지혜 (남색 아님)
};

export type Product = {
  slug: string; oh: keyof typeof OHAENG; hanja: string; name: string;
  kicker: string; title: string; lead: string;         // title: {b}..{/b}
  pains: string[]; gives: [string, string][];
  href: string; cta: string;                            // 실제 기능 진입
};

// Keep the original landing aliases, but use the same name and scope as the order page.
export const PRODUCTS: Product[] = PRODUCT_PAGES.flatMap(page => {
  const item = CAT_INFO[page.key];
  const guide = PRODUCT_GUIDES[page.key];
  return [page.slug, ...(page.old ?? [])].map((slug):Product => ({
    slug, oh:item.oh, hanja:item.hanja, name:item.name,
    kicker:page.kicker, title:page.hook, lead:page.sub, pains:page.pains,
    gives:[['무료로 보는 내용',page.free.join(' · ')], ['구매 후 이어지는 내용',page.paid.join(' · ')]],
    href:page.href, cta:guide.startLabel,
  }));
});
export const productBySlug = (s: string) => PRODUCTS.find(p => p.slug === s) || null;

// 통점 랜딩(/why) 카테고리별 오행색
export const PAIN_OH: Record<string, keyof typeof OHAENG> = {
  haha: 'su',            // 하한가: 흐름
  'losing-streak': 'to', // 연패: 버팀·기반
  'big-miss': 'geum',    // 큰 건: 결실·재물
  partner: 'hwa',        // 동업: 사람
  gwanjae: 'mok',        // 관재수: 관계·풀림
  jamin: 'geum', staff: 'hwa', slump: 'to', burnout: 'su', succession: 'mok',
  decision: 'geum', expand: 'hwa', betray: 'hwa', 'money-leak': 'geum',
  health: 'su', timing: 'to', start: 'hwa',
};
