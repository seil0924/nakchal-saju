import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CONCEPTS } from '@/lib/seo-concepts';
import SipsungCheck from '@/app/_components/SipsungCheck';
import { type Pattern } from '@/lib/sipsung';
import './concept.css';
import { ogCard, ogCardUrl } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';
import BossCard from '@/app/_components/BossCard';
import { TYCOONS } from '@/lib/tycoon';

const BASE = 'https://nakchalsaju.com';
const bySlug = (slug: string) => CONCEPTS.find(c => c.slug === decodeURIComponent(slug));

// 판정을 붙일 십성 페이지. 여기 없는 slug 는 글만 나간다.
const PATTERN_OF: Record<string, Pattern> = {
  '식신생재': 'siksin', '재다신약': 'jaeda', '식신제살': 'jesal',
};

export function generateStaticParams() { return CONCEPTS.map(c => ({ slug: c.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const c = bySlug(params.slug);
  if (!c) return { title: '사주 · 낙찰사주' };
  return { title: c.title, description: c.lead.slice(0, 155),
    alternates: { canonical: `/saju/${c.slug}` },
    openGraph: { title: c.title, description: c.lead.slice(0, 155), url: `${BASE}/saju/${c.slug}`, type: 'article', siteName: '낙찰사주',
      images: ogCard({ seal: '命', k: c.group, t: c.h1, s: c.lead.slice(0, 60) }) },
    twitter: { card: 'summary_large_image', title: c.title, description: c.lead.slice(0, 155),
      images: [ogCardUrl({ seal: '命', k: c.group, t: c.h1, s: c.lead.slice(0, 60) })] },
    keywords: [...c.keywords, '대표 사주', '낙찰사주'] };
}

export default function ConceptPage({ params }: { params: { slug: string } }) {
  const c = bySlug(params.slug);
  if (!c) return notFound();
  const siblings = CONCEPTS.filter(x => x.group === c.group && x.slug !== c.slug);
  const faqs = [
    { q: `${c.label} 대표는 어떤 유형인가요?`, a: c.lead },
    { q: `${c.label} 대표가 입찰·경영에서 유리하려면?`, a: c.sections[0]?.p ?? c.lead },
  ];
  const ld: any[] = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: c.h1, description: c.lead, publisher: { '@type': 'Organization', name: '낙찰사주', url: BASE }, mainEntityOfPage: `${BASE}/saju/${c.slug}` },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '사주', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: c.label, item: `${BASE}/saju/${c.slug}` },
    ] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ];
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <nav aria-label="위치" style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', marginBottom: 10 }}>{c.group} › {c.label}</nav>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="growth" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '4px 0 12px' }}>{c.h1}</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 18px' }}>{c.lead}</p>
        </div>
        {/* 검색해서 온 사람은 설명보다 '내 경우'를 먼저 본다. 판정을 글 위에 둔다. */}
        {PATTERN_OF[c.slug] && <SipsungCheck pattern={PATTERN_OF[c.slug]} />}
        {c.sections.map((s, i) => (
          <div key={i} style={card}>
            <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>{s.h}</div>
            <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{s.p}</p>
          </div>
        ))}
        {/* 일간 페이지는 검색 노출이 많다(을목 30일 2,829회). 새로 만든 일간별 페이지로 바로 넘긴다(2026-10-28). */}
        {c.group === '일간' && (() => {
          const il = c.slug.replace(/-일간$/, '');
          return (
            <div style={{ ...card, display: 'grid', gap: 8 }}>
              <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)' }}>{il} 일간 대표님께</div>
              <Link href={`/saeobunse/2027/${encodeURIComponent(il)}`} style={{ fontSize: 'var(--krds-pc-font-size-body-small)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-primary-60)' }}>2027년 정미년 {il} 일간 사업운, 움직일 달과 조심할 달</Link>
              <Link href={`/today/${encodeURIComponent(il)}`} style={{ fontSize: 'var(--krds-pc-font-size-body-small)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-primary-60)' }}>오늘 {il} 일간에게 넣기 편한 날인지</Link>
            </div>
          );
        })()}
        <BossCard total={TYCOONS.length} place="saju" head={{ eye: '무료 · 30초', title: '내 사주로는 어떤 대표일까', sub: '생년월일만 넣으면 오늘이 넣기 편한 날인지, 지금 달의 흐름, 대표 유형과 닮은 거장이 카드 한 장으로 나옵니다.' }} />
        <Link href="/reading?cat=daepyo" style={cta}>내 일간·오행으로 기본 성향 보기 →<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>기본 성향 무료 · 대표 사주 상세는 선택 구매</span></Link>
        <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '22px 0 10px' }}>자주 묻는 질문</div>
        {faqs.map((x, i) => (<div key={i} style={card}><div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>Q. {x.q}</div><p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{x.a}</p></div>))}
        {/* 같은 갈래가 하나뿐이면 제목만 남고 아래가 빈다. 그럴 땐 통째로 뺀다. */}
        {siblings.length > 0 && (<>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '20px 0 10px' }}>다른 {c.group} 보기</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
            {siblings.map(x => (<Link key={x.slug} href={`/saju/${x.slug}`} style={chip}>{x.label}</Link>))}
          </div>
        </>)}
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, marginBottom: 20 }}>※ 만세력·십성·오행 상성으로 산출한 명리 기반 참고·오락용 정보입니다.</p>
      </div>
    </div>
  );
}
const card: React.CSSProperties = { background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '15px 16px', marginBottom: 11 };
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none', marginTop: 6 };
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-primary-60)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
