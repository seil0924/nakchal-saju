import Mascot from '@/app/_components/Mascot';
import '@/app/en/date-picker/date-picker.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { TAEKIL, OFFICER_KO, taekilBySlug } from '@/lib/taekil';
import TaekilPick from '@/app/_components/TaekilPick';
import { ogCard, ogCardUrl } from '@/lib/og';
import { kstYmd } from '@/lib/kst';
import SiteTop from '@/app/_components/SiteTop';
import { TAEKIL_YEARS } from '@/lib/taekil-year';

// "앞으로 90일" 목록이라 배포 때 한 번 구우면 며칠 뒤엔 지난 날짜를 보여준다. 그래서 주기적으로 다시 굽는다.
// 내용은 KST 자정에 한 번 바뀐다. 한 시간 주기면 자정부터 1시까지 어제 날짜가 남아 있어서 5분으로 줄였다(2026-10-28).
// 다시 굽는 일은 방문이 있을 때만 일어나고 계산뿐이라 비용이 거의 없다.
export const revalidate = 300;

const BASE = 'https://nakchalsaju.com';

// 한글 슬러그다. 정적 세그먼트(app/택일)는 배포본에서 라우팅이 안 되지만
// 동적 세그먼트 값으로는 멀쩡히 돈다 — /saju/갑목-일간 이 그 증거다.
export function generateStaticParams() {
  return TAEKIL.map(t => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  let slug = params.slug; try { slug = decodeURIComponent(slug); } catch { }
  const t = taekilBySlug(slug);
  if (!t) return { title: { absolute: '택일 | 낙찰사주' } };
  const url = BASE + '/taekil/' + encodeURIComponent(t.slug);
  const card = { seal: '擇', k: t.kicker, t: t.kw, s: t.good.map(o => OFFICER_KO[o].hanja + OFFICER_KO[o].name).join(' · ') + ' · 앞으로 90일' };
  return {
    title: { absolute: t.h1 + ' | 낙찰사주' },
    description: t.lead + ' 건제십이신으로 앞으로 90일을 가립니다. 회원가입 없이 바로 봅니다.',
    keywords: [t.kw, t.slug, '택일', '좋은 날', '건제십이신', '길일'],
    alternates: { canonical: '/taekil/' + encodeURIComponent(t.slug) },
    openGraph: { title: t.h1, description: t.lead, url, type: 'article', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(card) },
    twitter: { card: 'summary_large_image', title: t.h1, description: t.lead, images: [ogCardUrl(card)] },
  };
}

export default function TaekilPage({ params }: { params: { slug: string } }) {
  let slug = params.slug; try { slug = decodeURIComponent(slug); } catch { }
  const t = taekilBySlug(slug);
  // 없는 슬러그는 404 대신 허브로 보낸다. 목록이 바뀌면 예전 주소가 죽는데,
  // CEO 페이지에서 그렇게 한 번 당했다 — 구글이 이미 물고 있던 주소가 통째로 404였다.
  if (!t) redirect('/taekil');

  const others = TAEKIL.filter(x => x.slug !== t.slug);
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'WebApplication',
      name: t.h1, applicationCategory: 'ReferenceApplication', operatingSystem: 'Any',
      url: BASE + '/taekil/' + encodeURIComponent(t.slug), inLanguage: 'ko',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      description: t.lead,
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '홈', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: '택일', item: BASE + '/taekil' },
        { '@type': 'ListItem', position: 3, name: t.kw, item: BASE + '/taekil/' + encodeURIComponent(t.slug) },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: t.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  return (
    <div className="app home taekil-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />

      <SiteTop />

      <div style={{ padding: '18px 18px 4px' }}>
        <nav aria-label="위치" style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', marginBottom: 10 }}>
          <Link href="/taekil" style={{ color: 'var(--krds-color-light-primary-60)', textDecoration: 'none', fontWeight: 'var(--krds-font-weight-bold)' }}>택일</Link> › {t.kw}
        </nav>
        <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', letterSpacing: '.24em', color: 'var(--krds-color-light-gray-60)', fontWeight: 'var(--krds-font-weight-bold)', marginBottom: 6 }}>{t.kicker}</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="timing" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '2px 0 10px' }}>{t.h1}</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 14px' }}>{t.lead}</p>
        </div>
      </div>

      <TaekilPick slug={t.slug} todayYmd={kstYmd()} />

      <div style={{ padding: '0 18px 6px', display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {TAEKIL_YEARS.map(y => (
          <Link key={y} href={`/taekil/${encodeURIComponent(t.slug)}/${y}`} style={{ ...chip, fontSize: 'var(--krds-pc-font-size-body-small)' }}>{y}년 열두 달 표 보기</Link>
        ))}
      </div>

      <section className="bz-read" style={{ padding: '0 18px 8px' }}>
        {t.body.map((b, i) => (
          <div key={i}>
            <h3>{b.h}</h3>
            <p>{b.p}</p>
          </div>
        ))}
      </section>

      <section style={{ padding: '4px 18px 0' }}>
        <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '10px 0 8px' }}>자주 묻는 질문</h2>
        {t.faq.map((f, i) => (
          <div key={i} style={card}>
            <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>Q. {f.q}</div>
            <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', lineHeight: 1.75, color: 'var(--krds-color-light-gray-80)', margin: 0 }}>{f.a}</p>
          </div>
        ))}
      </section>

      <section style={{ padding: '10px 18px 0' }}>
        <h2 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', margin: '10px 0 8px' }}>다른 날 고르기</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {others.map(x => (
            <Link key={x.slug} href={'/taekil/' + encodeURIComponent(x.slug)} style={chip}>{x.kw.replace(' 택일', '')}</Link>
          ))}
        </div>
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, margin: '14px 0 22px' }}>
          ※ 절기로 나눈 달과 그날의 일지로 건제십이신을 낸 참고·오락용 정보입니다.
          계약 조건·비용·사람이 먼저이고 이 글은 그 위에 얹는 것입니다. 투찰금액 산정 근거가 아닙니다.
        </p>
      </section>
    </div>
  );
}

const card: React.CSSProperties = {
  background: '#fff', border: '1px solid var(--line)', borderRadius: 12,
  padding: '13px 15px', marginBottom: 9,
};
const chip: React.CSSProperties = {
  fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-primary-60)', background: 'var(--krds-color-light-gray-5)',
  border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none',
};

