import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GUIDES } from '@/lib/seo-landings';
import { GUIDE_FAQS } from '@/lib/faq';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';
import BossCard from '@/app/_components/BossCard';
import { TYCOONS } from '@/lib/tycoon';

const BASE = 'https://nakchalsaju.com';
const bySlug = (slug: string) => GUIDES.find(g => g.slug === decodeURIComponent(slug));

export function generateStaticParams() { return GUIDES.map(g => ({ slug: g.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = bySlug(params.slug);
  if (!g) return { title: '낙찰사주' };
  return {
    title: g.title, description: g.lead.slice(0, 155),
    alternates: { canonical: `/guide/${g.slug}` },
    openGraph: { title: g.title, description: g.lead.slice(0, 155), url: `${BASE}/guide/${g.slug}`, type: 'article', siteName: '낙찰사주',
      images: ogCard({ seal: '札', k: '入札 四柱', t: g.title, s: '낙찰사주' }) },
    keywords: [...g.keywords, '낙찰사주', '입찰 사주'],
  };
}

export default function GuidePage({ params }: { params: { slug: string } }) {
  const g = bySlug(params.slug);
  if (!g) return notFound();
  const faqs = GUIDE_FAQS[g.slug] ?? [];
  const ld: any[] = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.lead, publisher: { '@type': 'Organization', name: '낙찰사주', url: BASE }, mainEntityOfPage: `${BASE}/guide/${g.slug}` },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '가이드', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: g.h1, item: `${BASE}/guide/${g.slug}` },
    ] },
  ];
  if (faqs.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="consult" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '4px 0 12px' }}>{g.h1}</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 18px' }}>{g.lead}</p>
        </div>
        {g.sections.map((s, i) => (
          <div key={i} style={card}>
            <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>{s.h}</div>
            <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{s.p}</p>
          </div>
        ))}
        <BossCard total={TYCOONS.length} place="guide" head={{ eye: '무료 · 30초', title: '오늘은 넣기 편한 날일까', sub: '생년월일만 넣으면 오늘이 넣기 편한 날인지, 지금 달의 흐름, 대표 유형과 닮은 거장이 카드 한 장으로 나옵니다.' }} />
        <Link href={g.ctaHref} style={cta}>{g.ctaText}<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>기본 풀이 무료 · 상세는 선택 구매</span></Link>
        {faqs.length > 0 && (<>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '24px 0 10px' }}>자주 묻는 질문</div>
          {faqs.map((f, i) => (
            <div key={i} style={card}>
              <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6, lineHeight: 1.5 }}>Q. {f.q}</div>
              <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{f.a}</p>
            </div>
          ))}
        </>)}
        {g.related && g.related.length > 0 && (<>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '20px 0 10px' }}>함께 보면 좋은 글</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
            {g.related.map((r, i) => (<Link key={i} href={r.href} style={chip}>{r.label}</Link>))}
          </div>
        </>)}
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, marginBottom: 20 }}>※ 만세력·십성·오행 상성으로 산출한 명리 기반 참고·오락용 정보입니다. 실제 투찰금액 산정의 근거로 사용할 수 없습니다.</p>
      </div>
    </div>
  );
}
const card: React.CSSProperties = { background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '15px 16px', marginBottom: 11 };
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none', marginTop: 6 };
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--navy)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
