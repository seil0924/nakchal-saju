import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ogCard, ogCardUrl } from '@/lib/og';
import { GLOSSARY, glossaryBySlug } from '@/lib/glossary';
import { getAllColumnSlugs } from '@/lib/column';
import SiteTop from '@/app/_components/SiteTop';
import BossCard from '@/app/_components/BossCard';
import { TYCOONS } from '@/lib/tycoon';

const BASE = 'https://nakchalsaju.com';

export function generateStaticParams() { return GLOSSARY.map(t => ({ slug: t.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const t = glossaryBySlug(params.slug);
  if (!t) return { title: '낙찰사주' };
  // 레이아웃 템플릿이 ' · 낙찰사주'를 뒤에 붙인다. 여기서 또 붙이면 제목에 두 번 나온다.
  const title = t.titleQ || `${t.term} 뜻: ${t.cat} 용어`;
  // 검색결과 설명은 질의에 곧장 답해야 한다. 두 문장 만에 우리 장사 이야기로 빠지면 아무도 안 누른다.
  const desc = (t.lead || t.def).slice(0, 155);
  return { title, description: desc, alternates: { canonical: `/glossary/${t.slug}` },
    keywords: [`${t.term} 뜻`, t.term, `${t.cat} 용어`, '낙찰사주 용어사전'],
    openGraph: { title: `${title} · 낙찰사주`, description: desc, url: `${BASE}/glossary/${t.slug}`, type: 'article', siteName: '낙찰사주',
      images: ogCard({ seal: '典', k: '用語 辭典', t: title, s: desc.slice(0, 60) }) },
    twitter: { card: 'summary_large_image', title, description: desc, images: [ogCardUrl({ seal: '典', k: '用語 辭典', t: title, s: desc.slice(0, 60) })] } };
}

export default function TermPage({ params }: { params: { slug: string } }) {
  const t = glossaryBySlug(params.slug);
  if (!t) return notFound();
  const published = t.see?.some(x => x.href.startsWith('/column/')) ? new Set(getAllColumnSlugs()) : null;
  const see = (t.see ?? []).filter(x => !x.href.startsWith('/column/') || published?.has(x.href.slice('/column/'.length)));
  const rel = (t.related || []).map(name => GLOSSARY.find(x => x.term.startsWith(name) || x.slug === name)).filter(Boolean) as typeof GLOSSARY;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'DefinedTerm', '@id': `${BASE}/glossary/${t.slug}#term`, name: t.term, description: t.def, url: `${BASE}/glossary/${t.slug}`,
      inDefinedTermSet: { '@type': 'DefinedTermSet', '@id': `${BASE}/glossary#set`, name: '낙찰사주 입찰·명리 용어사전', url: `${BASE}/glossary` } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '용어사전', item: `${BASE}/glossary` },
      { '@type': 'ListItem', position: 2, name: t.term, item: `${BASE}/glossary/${t.slug}` },
    ] },
  ];
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', letterSpacing: '.24em', color: 'var(--krds-color-light-gray-60)', fontWeight: 'var(--krds-font-weight-bold)', marginBottom: 6 }}>{t.cat} 用語{t.hanja ? ` · ${t.hanja}` : ''}</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="think" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.35, color: 'var(--ink)', margin: '2px 0 12px' }}>{t.term}</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-medium)', lineHeight: 1.85, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 18px' }}>{t.def}</p>
        </div>
        {(t.long || []).map((s, i) => (
          <div key={i} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '15px 16px', marginBottom: 11 }}>
            <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>{s.h}</div>
            <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{s.p}</p>
          </div>
        ))}
        {see.length > 0 && (<>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '8px 0 10px' }}>더 읽을 글</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 18px', display: 'grid', gap: 8 }}>
            {see.map(s => (<li key={s.href}><Link href={s.href} style={seeLink}>{s.label} →</Link></li>))}
          </ul>
        </>)}
        {rel.length > 0 && (<>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '8px 0 10px' }}>연관 용어</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            {rel.map(r => (<Link key={r.slug} href={`/glossary/${r.slug}`} style={chip}>{r.term}</Link>))}
          </div>
        </>)}
        {/* 입찰 용어로 들어오는 사람이 실제 입찰하는 대표다(기초금액·투찰·추정가격·관급공사 뜻, 30일 유입 39회). 입력 없이 바로 보는 페이지로 먼저 넘긴다(2026-10-28). */}
        <Link href={t.cat === '입찰·조달' ? '/today' : '/saeobunse/2027'} style={next}>
          {t.cat === '입찰·조달' ? '투찰을 앞두셨다면, 오늘이 내 일간에게 넣기 편한 날인지 보기' : '2027년 정미년, 내 일간의 움직일 달과 조심할 달 보기'}
          <span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-gray-60)', marginTop: 3 }}>입력 없이 바로 · 무료</span>
        </Link>
        {/* 들어온 사람 열에 아홉은 이 한 장만 보고 나간다(GA 28일, 세션당 1.26장). 다른 화면으로 보내지 않고 여기서 바로 뽑게 한다(2026-11-30). */}
        <BossCard total={TYCOONS.length} place="glossary" head={{ eye: '무료 · 30초', title: t.cat === '입찰·조달' ? '오늘은 넣기 편한 날일까' : '나는 어떤 대표일까', sub: '생년월일만 넣으면 오늘이 넣기 편한 날인지, 지금 달의 흐름, 대표 유형과 닮은 거장이 카드 한 장으로 나옵니다.' }} />
        <Link href="/reading?cat=sajeong" style={cta}>오늘의 투찰 택일 무료로 보기 →<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>오늘부터 7일 무료 · 30일 전체는 선택 구매</span></Link>
        <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '20px 0 10px' }}>다른 용어</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 22 }}>
          {GLOSSARY.filter(x => x.slug !== t.slug && x.cat === t.cat).slice(0, 12).map(x => (<Link key={x.slug} href={`/glossary/${x.slug}`} style={chip}>{x.term}</Link>))}
        </div>
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, marginBottom: 20 }}>※ {t.cat === '명리·사주' ? '명리 기반 참고·오락용 해석입니다.' : '일반적 설명으로, 실제 제도는 공고문·관련 법령을 따릅니다.'}</p>
      </div>
    </div>
  );
}
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none', marginTop: 6 };
const next: React.CSSProperties = { display: 'block', background: 'var(--krds-color-light-information-5)', color: 'var(--krds-color-light-primary-60)', borderRadius: 12, padding: '13px 15px', fontSize: 'var(--krds-pc-font-size-body-small)', fontWeight: 'var(--krds-font-weight-bold)', textDecoration: 'none', marginBottom: 10 };
const seeLink: React.CSSProperties = { display: 'block', fontSize: 'var(--krds-pc-font-size-body-small)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--navy)', background: '#fff', border: '1px solid var(--line)', borderRadius: 10, padding: '11px 14px', textDecoration: 'none' };
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--navy)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
