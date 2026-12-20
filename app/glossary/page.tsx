import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import { ogCard } from '@/lib/og';

const CARD = { seal: '典', k: '用語 辭典', t: '입찰·명리 용어사전', s: '조달 실무 용어와 사주 용어를 한자리에' };
import Link from 'next/link';
import { GLOSSARY, glossaryByCat } from '@/lib/glossary';
import { CONCEPTS } from '@/lib/seo-concepts';
import SiteTop from '@/app/_components/SiteTop';

const BASE = 'https://nakchalsaju.com';
const slugify = (s: string) => s;

export const metadata: Metadata = {
  title: '입찰·명리 용어사전: 사정률·적격심사·일간·대운까지',
  description: '공공입찰·조달 용어(사정률·낙찰하한율·적격심사·종합심사)와 사주명리 용어(일간·십성·대운·세운·관재수)를 한자리에서 명확히 정의합니다.',
  alternates: { canonical: '/glossary' },
  keywords: ['입찰 용어', '조달 용어', '사정률 뜻', '적격심사 뜻', '사주 용어', '명리 용어', '일간 뜻', '대운 뜻', '낙찰사주'],
  openGraph: { title: '입찰·명리 용어사전 | 낙찰사주', description: '입찰·조달·사주명리 핵심 용어 정의', url: `${BASE}/glossary`, type: 'article', siteName: '낙찰사주', images: ogCard(CARD) },
};

const cats: ('입찰·조달' | '명리·사주')[] = ['입찰·조달', '명리·사주'];

export default function GlossaryPage() {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'DefinedTermSet', '@id': `${BASE}/glossary#set`, name: '낙찰사주 입찰·명리 용어사전', url: `${BASE}/glossary`,
      hasDefinedTerm: GLOSSARY.map(t => ({ '@type': 'DefinedTerm', '@id': `${BASE}/glossary/${t.slug}#term`, name: t.term, description: t.def, url: `${BASE}/glossary/${t.slug}`, inDefinedTermSet: `${BASE}/glossary#set` })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: '용어사전', item: `${BASE}/glossary` },
    ] },
  ];
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-primary-60)', fontWeight: 'var(--krds-font-weight-bold)', marginBottom: 6 }}>용어사전</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="think" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '2px 0 8px' }}>입찰·명리 용어사전</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 16px' }}>공공입찰·조달과 사주명리의 핵심 용어를 한자리에서 명확히 정의합니다. 각 용어를 눌러 자세한 뜻과 연관어를 확인하세요.</p>
        </div>
        {cats.map(cat => (
          <section key={cat} style={{ marginBottom: 18 }}>
            <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '6px 0 10px' }}>{cat} 용어</div>
            <dl style={{ margin: 0 }}>
              {glossaryByCat(cat).map(t => (
                <div key={t.slug} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '13px 15px', marginBottom: 9 }}>
                  <dt style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--ink)', marginBottom: 5 }}>
                    <Link href={`/glossary/${t.slug}`} style={{ color: 'var(--navy)', textDecoration: 'none' }}>{t.term}{t.hanja && t.hanja !== t.term ? '' : ''}</Link>
                  </dt>
                  <dd style={{ margin: 0, fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.72, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)' }}>{t.def}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        {/* 일간·오행·십성 풀이 18장. 사이트맵엔 있었지만 사이트 안에서 사람이 닿을 길이 없었다
            · 서로끼리만 링크돼 고립돼 있었다. 용어사전이 이 개념들의 자연스러운 입구다. */}
        <section style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '6px 0 6px' }}>일간·오행·십성 풀이</div>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', lineHeight: 1.7, color: 'var(--krds-color-light-gray-60)', margin: '0 0 10px', fontWeight: 'var(--krds-font-weight-regular)' }}>
            내 일간이 무엇이고 어떤 그릇인지, 오행이 치우치면 무엇이 문제인지 낱장으로 풀어 두었습니다.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {CONCEPTS.map(c => (
              <Link key={c.slug} href={`/saju/${c.slug}`} style={chip}>{c.slug.replace(/-/g, ' ')}</Link>
            ))}
          </div>
        </section>

        <Link href="/reading?cat=sajeong" style={cta}>오늘의 투찰 택일 무료로 보기 →<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>오늘부터 7일 무료 · 30일 전체는 선택 구매</span></Link>
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, margin: '14px 0 22px' }}>※ 명리 용어 해석은 참고·오락용이며, 입찰·조달 용어는 일반적 설명으로 실제 제도는 공고문·관련 법령을 따릅니다.</p>
      </div>
    </div>
  );
}
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-primary-60)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none', marginTop: 6 };
