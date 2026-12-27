import Mascot from '@/app/_components/Mascot';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getColumn, getAllColumns, type ColumnMeta } from '@/lib/column';
import { conceptsFor } from '@/lib/concept-links';
import { nextSteps } from '@/lib/column-next';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard } from '@/lib/og';
import { storyFor } from '@/lib/tiger-stories';
import ColumnShare from '../ColumnShare';
import { ColumnReturn } from '../ColumnList';
import '../column.css';

export const dynamic = 'force-dynamic';

const BASE = 'https://nakchalsaju.com';

// 같은 태그를 많이 공유하는 칼럼을 관련글로 고른다.
// 사이트 공통 태그는 제외하고 같은 점수일 때는 발행 시각이 늦은 글을 먼저 보여 준다.
function relatedColumns(slug: string, tags: string[], limit = 4) {
  const mine = new Set(tags.filter(t=>!['낙찰사주','사주','대표 사주'].includes(t)));
  return getAllColumns()
    .filter(c => c.slug !== slug)
    .map(c => ({ c, score: c.tags.reduce((n, t) => n + (mine.has(t) ? 1 : 0), 0) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || b.c.publishedAt.localeCompare(a.c.publishedAt))
    .slice(0, limit)
    .map(x => x.c);
}

function cover(p:ColumnMeta) {
  if(p.cover) return new URL(p.cover,BASE).href;
  const mid=Math.floor(p.title.length/2);
  const spaces=Array.from(p.title.matchAll(/ /g),m=>m.index!).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid));
  const at=spaces[0]??mid;
  const title=p.title.length>16?p.title.slice(0,at)+'\n'+p.title.slice(at).trim():p.title;
  return BASE+ogCard({seal:'筆', k:'사장님을 위한 사주 칼럼',t:title,s:p.tags.slice(0,3).join(' · ')})[0].url;
}
function schema(data:object) {
  return JSON.stringify(data).replace(/</g,'\\u003c');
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
      locale: 'ko_KR', siteName: '낙찰사주', publishedTime: p.publishedAt, modifiedTime: p.updated || p.publishedAt,
      url: `${BASE}/column/${p.slug}`,
      images: [{url:cover(p),alt:p.title}],
    },
    twitter: { card: 'summary_large_image', images:[cover(p)], title: p.title, description: p.description },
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
  const [primary, secondary] = nextSteps(p.title, p.tags);
  const linked=storyFor(p.html.match(/href="\/landing\/([a-z]+)"/)?.[1]??'');
  const next1=linked ? {href:'/landing/'+linked.topic,title:linked.headline,sub:'내 생년월일로 기본 풀이 무료로 보기'} : primary;
  const next2=linked ? primary : secondary;
  const breadcrumbs={
    '@context':'https://schema.org','@type':'BreadcrumbList',
    itemListElement:[['낙찰사주','/'],['사주 칼럼','/column'],[p.title,'/column/'+p.slug]].map(([name,path],i)=>({
      '@type':'ListItem',position:i+1,name,item:BASE+path,
    })),
  };

  // Article 구조화 데이터 — 구글이 발행일·제목·저자를 정확히 인식
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: p.title,
    description: p.description,
    datePublished: p.publishedAt,
    dateModified: p.updated || p.publishedAt,
    inLanguage: 'ko',
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${BASE}/column/${p.slug}` },
    author: { '@type': 'Organization', name: '낙찰사주 편집팀', url: BASE+'/column' },
    publisher: { '@type': 'Organization', name: '낙찰사주', url: BASE },
    image: [cover(p)],
    url: BASE+'/column/'+p.slug, articleSection:'사주 칼럼',
    isPartOf: {'@type':'CollectionPage',url:BASE+'/column',name:'사장님 사주 칼럼'},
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema(ld) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema(faqLd) }} />}

      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:schema(breadcrumbs)}} />
      <SiteTop />

      <article className="colbody" id="main-content" tabIndex={-1}>
        <div className="colmeta"><ColumnReturn slug={p.slug} /> · <time dateTime={p.publishedAt}>{fmtDate(p.date)}{p.publishedAt.slice(11,16)!=='00:00' && ' '+p.publishedAt.slice(11,16)}</time> · {p.readingMin}분 읽기</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="consult" width={135} decorative eager />
          <h1>{p.title}</h1>
        </div>
        <div className="colby">글 · 낙찰사주 편집팀{p.updated && ` · 수정 ${fmtDate(p.updated)}`}</div>
        <div className="rule" />
        <div className="prose" dangerouslySetInnerHTML={{ __html: p.html }} />
        <ColumnShare title={p.title} slug={p.slug}/>
        <div className="colmeta"><ColumnReturn slug={p.slug} /></div>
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
        {p.tags.length > 0 && (
          <div className="coltags">{p.tags.map(t => <span key={t}>#{t}</span>)}</div>
        )}
      </article>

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
