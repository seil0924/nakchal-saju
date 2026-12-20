import Mascot from '@/app/_components/Mascot';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getColumn, getAllColumnSlugs, getAllColumns } from '@/lib/column';
import { conceptsFor } from '@/lib/concept-links';
import { nextSteps } from '@/lib/column-next';
import SiteTop from '@/app/_components/SiteTop';
import BossCard from '@/app/_components/BossCard';
import { TYCOONS } from '@/lib/tycoon';

const BASE = 'https://nakchalsaju.com';

// 같은 태그를 많이 공유하는 칼럼을 관련글로 고른다.
// 94편이 서로 링크되면 내부 링크 그래프가 생겨 크롤러가 목록 페이지 없이도 깊이 들어온다.
function relatedColumns(slug: string, tags: string[], limit = 4) {
  const mine = new Set(tags);
  return getAllColumns()
    .filter(c => c.slug !== slug)
    .map(c => ({ c, score: c.tags.reduce((n, t) => n + (mine.has(t) ? 1 : 0), 0) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.c.date < b.c.date ? 1 : -1))
    .slice(0, limit)
    .map(x => x.c);
}

export function generateStaticParams() {
  return getAllColumnSlugs().map(slug => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getColumn(params.slug);
  if (!p) return { title: '사주 칼럼 · 낙찰사주' };
  return {
    title: p.title,
    description: p.description,
    keywords: p.tags,
    alternates: { canonical: `/column/${p.slug}` },
    openGraph: {
      title: p.title, description: p.description, type: 'article',
      locale: 'ko_KR', siteName: '낙찰사주', publishedTime: p.date, modifiedTime: p.updated || p.date,
      url: `${BASE}/column/${p.slug}`,
      images: p.cover ? [{ url: p.cover }] : [{ url: '/api/og' }],
    },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description },
  };
}

function fmtDate(d: string): string {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${y}. ${m}. ${day}`;
}

export default function ColumnPost({ params }: { params: { slug: string } }) {
  const p = getColumn(params.slug);
  if (!p) notFound();
  const rel = relatedColumns(p.slug, p.tags);
  const concepts = conceptsFor(p.title, p.tags);
  const [next1, next2] = nextSteps(p.title, p.tags);

  // Article 구조화 데이터 — 구글이 발행일·제목·저자를 정확히 인식
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: p.title,
    description: p.description,
    datePublished: p.date,
    dateModified: p.updated || p.date,
    inLanguage: 'ko',
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${BASE}/column/${p.slug}` },
    author: { '@type': 'Organization', name: '낙찰사주' },
    publisher: { '@type': 'Organization', name: '낙찰사주', url: BASE },
    ...(p.cover ? { image: [BASE + p.cover] } : {}),
    keywords: p.tags.join(', '),
  };

  // FAQPage 구조화데이터 — FAQ가 있는 글이면 검색 리치결과·AI(GEO) 인용에 사용
  const faqLd = p.faq && p.faq.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: p.faq.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  } : null;

  return (
    <div className="app home5 colpost">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}

      <SiteTop />

      <article className="colbody">
        <div className="colmeta">{fmtDate(p.date)} · {p.readingMin}분 읽기{p.updated && ` · 수정 ${fmtDate(p.updated)}`}</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="consult" width={135} decorative eager />
          <h1>{p.title}</h1>
        </div>
        <div className="colby">글 · 낙찰사주 편집팀 · 만세력(萬歲曆) 천문 계산 기반</div>
        {p.tags.length > 0 && (
          <div className="coltags">{p.tags.map(t => <span key={t}>#{t}</span>)}</div>
        )}
        <div className="rule" />
        <div className="prose" dangerouslySetInnerHTML={{ __html: p.html }} />
        {p.faq && p.faq.length > 0 && (
          <section className="colfaq">
            <h2>자주 묻는 질문</h2>
            {p.faq.map((f, i) => (
              <div className="colfaq-item" key={i}>
                <p className="q">Q. {f.q}</p>
                <p className="a">{f.a}</p>
              </div>
            ))}
          </section>
        )}
      </article>

      {/* 다 읽은 자리에서 바로 이어지는 무료 입구. 글 주제에 맞춰 고른다(lib/column-next). 예전엔 관련 글 목록 아래, 모든 글에 같은 버튼이었다. */}
      <div style={{ padding: '0 18px' }}><BossCard total={TYCOONS.length} place="column" head={{ eye: '무료 · 30초', title: '나는 어떤 대표일까', sub: '생년월일만 넣으면 오늘이 넣기 편한 날인지, 지금 달의 흐름, 대표 유형과 닮은 거장이 카드 한 장으로 나옵니다.' }} /></div>
      <section className="colnext" aria-label="이 글 다음에 볼 것">
        <div className="colrel-hd">이 글 다음에 볼 것</div>
        <Link className="fullcta" href={next1.href}>{next1.title} <small>{next1.sub}</small></Link>
        <Link className="colnext-sub" href={next2.href}><b>{next2.title}</b><span>{next2.sub}</span></Link>
      </section>

      {/* 관련 칼럼: 내부 링크 그래프. 크롤러 진입 경로이자 체류 시간 확보 */}
      {rel.length > 0 && (
        <nav className="colrel" aria-label="관련 칼럼">
          <div className="colrel-hd">이어서 읽어볼 글</div>
          <ul>
            {rel.map(r => (
              <li key={r.slug}>
                <Link href={`/column/${r.slug}`}>
                  <span className="crt">{r.title}</span>
                  <span className="crd">{fmtDate(r.date)} · {r.readingMin}분</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}


      {/* 개념 페이지로 가는 다리. /saju/* 18장은 검색으로 사람이 들어오는데
          사이트 안에서 그리로 가는 링크가 /glossary 한 곳뿐이라 고아였다. */}
      {concepts.length > 0 && (
        <nav className="colrel" aria-label="관련 사주 개념">
          <div className="colrel-hd">이 글에 나온 개념 바로 보기</div>
          <ul>
            {concepts.map(c => (
              <li key={c.slug}>
                <Link href={`/saju/${c.slug}`}>
                  <span className="crt">{c.h1}</span>
                  <span className="crd">{c.group} · 내 사주로 확인</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="foot">
        <div className="crule" />
        <div className="colo">士</div>
        명리 기반 참고 정보입니다 · 투찰금액 산정 근거가 아닙니다<br />
        <Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보처리방침</Link> · <Link href="/refund">청약철회·환불</Link>
      </div>
    </div>
  );
}
