import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { INDUSTRIES } from '@/lib/seo-landings';
import { CLIENTS, clientSlug } from '@/lib/clients';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';

const BASE = 'https://nakchalsaju.com';
const bySlug = (slug: string) => INDUSTRIES.find(r => r.slug === decodeURIComponent(slug));

export function generateStaticParams() { return INDUSTRIES.map(r => ({ slug: r.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const r = bySlug(params.slug);
  if (!r) return { title: '낙찰사주' };
  const title = `${r.name} 대표 입찰 사주: 낙찰 흐름과 발주처 궁합`;
  const description = `${r.name} 대표님을 위한 입찰 사주: 오늘의 투찰 택일과 7일 흐름, 발주처 기본 궁합은 무료입니다. ${r.intro}`.slice(0, 155);
  return { title, description, alternates: { canonical: `/industry/${r.slug}` },
    openGraph: { title, description, url: `${BASE}/industry/${r.slug}`, type: 'article', siteName: '낙찰사주',
      images: ogCard({ seal: '業', k: '業種 入札', t: `${r.name} 대표 입찰 사주`, s: '낙찰 흐름과 발주처 궁합' }) },
    keywords: [...r.keywords, '업종별 입찰', '낙찰사주'] };
}

export default function IndustryPage({ params }: { params: { slug: string } }) {
  const r = bySlug(params.slug);
  if (!r) return notFound();
  const rel = CLIENTS.filter(c => r.clients.includes(c.name));
  const faqs = [
    { q: `${r.name} 입찰에 사주가 도움이 되나요?`, a: `${r.name} 입찰은 면허·실적과 적격심사 정량 배점이 당락을 가르므로 서류 완결성이 최우선입니다. 사주는 낙찰을 예측하는 게 아니라, 큰 건을 어느 날 던질지와 어떤 발주처가 대표님과 맞는지의 참고로 곁들이는 것입니다.` },
    { q: `${r.name} 대표는 어떤 기질이 유리한가요?`, a: r.myeong },
  ];
  const ld: any[] = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '업종별 입찰', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: `${r.name} 입찰`, item: `${BASE}/industry/${r.slug}` },
    ] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ];
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-primary-60)', fontWeight: 'var(--krds-font-weight-bold)', marginBottom: 6 }}>업종별 입찰</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="growth" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '2px 0 10px' }}>{r.name} 대표: 입찰 흐름과 발주처 궁합</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 16px' }}>{r.intro}</p>
        </div>
        <div style={card}><div style={h}>{r.name} 입찰·적격심사 특성</div><p style={p}>{r.trait}</p></div>
        <div style={card}><div style={h}>명리로 보는 {r.name} 대표</div><p style={p}>{r.myeong}</p></div>

        <Link href="/reading?cat=sajeong" style={cta}>오늘의 투찰 택일 무료로 보기 →<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>오늘부터 7일 무료 · 30일 전체는 선택 구매</span></Link>

        {rel.length > 0 && (<>
        <div style={{ ...h, margin: '22px 0 10px' }}>{r.name} 주요 발주처 궁합</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          {rel.map(c => (
            <Link key={c.name} href={`/balju/${clientSlug(c.name)}`} style={row}>
              <b style={{ color: 'var(--navy)', fontFamily: 'var(--serif)' }}>{c.name}</b>
              <span style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>{c.date.slice(0, 4)} 설립 · {c.cat} ›</span>
            </Link>
          ))}
        </div></>)}

        <div style={{ ...h, margin: '22px 0 10px' }}>자주 묻는 질문</div>
        {faqs.map((x, i) => (
          <div key={i} style={card}><div style={{ ...h, fontSize: 'var(--krds-pc-font-size-body-small)', marginBottom: 6 }}>Q. {x.q}</div><p style={p}>{x.a}</p></div>
        ))}
        <div style={{ ...h, margin: '18px 0 10px' }}>다른 업종</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
          {INDUSTRIES.filter(x => x.slug !== r.slug).map(x => (<Link key={x.slug} href={`/industry/${x.slug}`} style={chip}>{x.name}</Link>))}
        </div>
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, marginBottom: 20 }}>※ 만세력·십성·오행 상성으로 산출한 명리 기반 참고·오락용 정보입니다. 실제 투찰금액 산정 근거가 아닙니다.</p>
      </div>
    </div>
  );
}
const card: React.CSSProperties = { background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '15px 16px', marginBottom: 11 };
const h: React.CSSProperties = { fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 };
const p: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' };
const row: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-small)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '12px 14px', textDecoration: 'none' };
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none', marginTop: 6 };
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--navy)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
