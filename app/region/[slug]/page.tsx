import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { REGIONS } from '@/lib/seo-landings';
import { CLIENTS, clientSlug } from '@/lib/clients';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';

const BASE = 'https://nakchalsaju.com';
const bySlug = (slug: string) => REGIONS.find(r => r.slug === decodeURIComponent(slug));
const NATIONAL = ['한국도로공사', '한국토지주택공사(LH)', '조달청', '한국전력공사(KEPCO)'];

export function generateStaticParams() { return REGIONS.map(r => ({ slug: r.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const r = bySlug(params.slug);
  if (!r) return { title: '낙찰사주' };
  const title = `${r.name} 입찰 사주: 지역 발주처 궁합과 낙찰 흐름`;
  const description = `${r.name} 지역 발주처(${r.clients.join('·')})와 대표님의 기본 궁합, 오늘부터 7일간의 투찰 흐름은 무료입니다. ${r.intro}`;
  return { title, description, alternates: { canonical: `/region/${r.slug}` },
    openGraph: { title, description, url: `${BASE}/region/${r.slug}`, type: 'article', siteName: '낙찰사주',
      images: ogCard({ seal: '地', k: '地域 發注處', t: `${r.name} 입찰 사주`, s: '지역 발주처 궁합 · 낙찰사주' }) },
    keywords: [`${r.name} 입찰`, `${r.name} 조달`, `${r.name} 발주처`, `${r.name} 입찰 사주`, '지역 입찰', '낙찰사주'] };
}

export default function RegionPage({ params }: { params: { slug: string } }) {
  const r = bySlug(params.slug);
  if (!r) return notFound();
  const localClients = CLIENTS.filter(c => r.clients.includes(c.name));
  const faqs = [
    { q: `${r.name} 지역 입찰은 어떤 특성이 있나요?`, a: r.industry },
    { q: `${r.name}에서 대표에게 유리한 발주처는 어디인가요?`, a: `${r.clients.join('·')} 등 ${r.name} 주요 발주처와 대표님 사주(설립일)의 궁합을 견줘, 그 판이 대표님과 맞는지 참고합니다. 지역제한·지역 가점을 함께 챙기면 유리합니다.` },
  ];
  const ld: any[] = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '지역 입찰', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: `${r.name} 입찰`, item: `${BASE}/region/${r.slug}` },
    ] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ];
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="client" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '4px 0 10px' }}>{r.name} 입찰: 지역 발주처와 내 궁합</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 14px' }}>{r.intro}</p>
        </div>
        <div style={card}><div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>{r.name} 입찰·조달 특성</div><p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{r.industry}</p></div>

        {localClients.length > 0 && (<>
        <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '14px 0 10px' }}>{r.name} 주요 발주처</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          {localClients.map(c => (
            <Link key={c.name} href={`/balju/${clientSlug(c.name)}`} style={row}>
              <b style={{ color: 'var(--navy)', fontFamily: 'var(--serif)' }}>{c.name}</b>
              <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>{c.date.slice(0, 4)} 설립 · {c.cat} ›</span>
            </Link>
          ))}
        </div>
        </>)}

        <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '4px 0 10px' }}>전국 공통 핵심 발주처</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {NATIONAL.map(n => (<Link key={n} href={`/balju/${clientSlug(n)}`} style={chip}>{n}</Link>))}
        </div>

        <Link href="/reading?cat=sajeong" style={cta}>오늘의 투찰 택일 무료로 보기 →<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>오늘부터 7일 무료 · 30일 전체는 선택 구매</span></Link>
        <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '22px 0 10px' }}>자주 묻는 질문</div>
        {faqs.map((x, i) => (<div key={i} style={card}><div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>Q. {x.q}</div><p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{x.a}</p></div>))}

        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, margin: '18px 0 20px' }}>※ 발주처 설립일은 공개 연혁 기준 자체 DB이며, 명리 기반 참고·오락용 정보입니다. 실제 투찰 판단의 근거로 사용할 수 없습니다.</p>
      </div>
    </div>
  );
}
const card: React.CSSProperties = { background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '15px 16px', marginBottom: 11 };
const row: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-small)', display: 'flex', flexDirection: 'column', gap: 3, background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '12px 14px', textDecoration: 'none' };
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none' };
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--navy)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
