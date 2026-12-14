import '@/app/_components/ilgan.css';
import '../fortune.css';
// /fortune/2027 — 누구나 읽는 신년운세(2026-12-08, 낙찰사주 2.0 기획서 12번).
// 계산은 /saeobunse/2027(사업운)과 같고 문장이 다르다. 해마다 FORTUNE_YEARS 에 한 해씩 더한다. 지난 해 주소는 그대로 둔다.
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {newYear2027} from '@/lib/new-year-2027';
import { notFound } from 'next/navigation';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { kstYmd } from '@/lib/kst';
import { ILGAN } from '@/lib/ilgan';
import { yearRead } from '@/lib/fortune';
import FortuneMine from '../FortuneMine';
import AdSlot from '@/app/_components/AdSlot';

// 신년운세를 깔아 둔 해. 다음 해는 가을에 달력과 문장을 확인한 뒤 더한다.
const FORTUNE_YEARS = [2027];
export const dynamicParams = false;
export const revalidate = 3600;
export function generateStaticParams() { return FORTUNE_YEARS.map(y => ({ year: String(y) })); }
const BASE = 'https://nakchalsaju.com';

export function generateMetadata({ params }: { params: { year: string } }): Metadata {
  const year = Number(params.year);
  if (!FORTUNE_YEARS.includes(year)) return { title: '신년운세' };
  const y = yearRead(0, year);
  const t = `${year}년 ${y.ganjiKo}년 신년운세`;
  const d = `${year}년 ${y.ganjiKo}년(${y.name})이 내 일간에게 어떤 해인지, 2026년과 달라지는 사업운과 금전운, 계약에서 주의할 점을 알아보세요. 내 생년월일로 1~12월을 무료로 풀어 드립니다.`;
  const card = { seal: y.ganji[0], k: `${year} 신년운세`, t: `${year}년 ${y.ganjiKo}년\n신년운세`, s: '한 해의 주제와 열두 달 · 무료' };
  return {
    title: { absolute: `${t}: 일간별 한 해와 열두 달 | 낙찰사주` }, description: d,
    keywords: [`${year} 신년운세`, `${year}년 운세`, `${y.ganjiKo}년 운세`, '신년운세', '일간별 운세', '무료 신년운세'],
    alternates: { canonical: `/fortune/${year}` },
    openGraph: { title: t, description: d, url: `${BASE}/fortune/${year}`, type: 'article', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(card) },
    twitter: { card: 'summary_large_image', title: t, description: d, images: [ogCardUrl(card)] },
  };
}

export default function FortuneYear({ params }: { params: { year: string } }) {
  const year = Number(params.year);
  if (!FORTUNE_YEARS.includes(year)) return notFound();
  const rows = ILGAN.map(x => ({ x, y: yearRead(x.idx, year) }));
  const y0 = rows[0].y;
  const faq = [
    { q: `${year}년 운세는 언제부터인가요?`, a: `명리에서 해는 입춘에 바뀝니다. ${year}년 ${y0.ganjiKo}년은 ${y0.start}에 시작합니다. 그 전까지는 아직 지난해의 흐름으로 봅니다.` },
    { q: '내 일간은 어떻게 아나요?', a: '태어난 날의 천간이 일간입니다. 위 칸에 생년월일을 넣으면 일간을 찾아 그 일간의 한 해를 바로 보여 드립니다.' },
    { q: '띠로 보는 운세와 무엇이 다른가요?', a: '띠는 태어난 해의 지지 하나를 봅니다. 여기서는 태어난 날의 천간인 일간을 기준으로, 그해의 천간과 지지가 나에게 무슨 별인지를 봅니다. 같은 띠라도 일간이 다르면 다르게 읽습니다.' },
    { q: '이대로 되나요?', a: '명리는 전통 해석이며 앞일을 맞히는 계산이 아닙니다. 한 해의 주제를 미리 생각해 보는 참고로 쓰시고, 중요한 결정의 근거로 삼지 마세요.' },
  ];
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: `${year}년 신년운세`, item: `${BASE}/fortune/${year}` },
    ] },
  ];
  return (
    <div className="app il-app ft-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <header className="ny-hero">
        <div className="ny-top">
          <div><p className="il-eye">붉은 양의 해 · 정미년</p><h1>{year}년 신년운세</h1></div>
          <Image src="/tiger/growth.webp" width={130} height={95} priority alt="" />
        </div>
        <h2>작년에 만난 손님, 올해는 왜 다시 올까요?</h2>
        <p>2026년 병오년의 불을 멀리까지 비추는 해에 비유한다면, 2027년 정미년의 불은 한 가지 일에 오래 집중하는 등불에 가까워요. 그 아래에는 여름의 열기를 머금은 흙이 있습니다.</p>
        <p>지난해 새 거래처를 넓혔다면 올해는 그중 누가 다시 주문할지 살펴보세요. 첫 납품 뒤 한 달쯤 지나 사용법을 알려 주거나 점검을 제안하는 일이 두 번째 매출로 이어질 수 있어요.</p>
        <a className="ny-jump" href="#my-fortune">내 생년월일로 월별 운세 무료로 보기 ↓</a>
        <dl className="ny-seasons">
          <div><dt>1~4월 · 사업운</dt><dd>1월은 아직 병오년입니다. 미룬 주문을 마치고 2월 4일 입춘부터 봄까지는 단골이 자주 부탁한 일을 새 상품으로 시험해 보세요.</dd></div>
          <div><dt>5~7월 · 계약과 동업</dt><dd>여름에는 불기운이 강해져 일을 빨리 벌이기 쉬워요. 특히 해와 달이 모두 정미인 7월에는 함께 일할 사람과 비용을 나눌 기준부터 맞춰 보세요.</dd></div>
          <div><dt>8~10월 · 금전운</dt><dd>가을은 결실을 가리는 때예요. 가장 많이 팔린 품목이 재료비와 인건비를 빼고도 제일 많이 남았는지 살펴보세요.</dd></div>
          <div><dt>11~12월 · 재계약</dt><dd>겨울은 이어 갈 인연을 고르는 때예요. 연말에 다시 연락할 곳과 내년부터 단가를 바꿀 곳을 나눠 두세요.</dd></div>
        </dl>
      </header>
      <section id="my-fortune" className="il-sec" aria-label="내 생년월일로 보기">
        <FortuneMine mode="year" year={year} today={kstYmd()} />
      </section>
      <section className="il-sec" aria-labelledby="ft-years-h">
        <h2 id="ft-years-h" className="il-h">일간별 {year}년</h2>
        <ul className="ft-jump" aria-label="일간 바로가기">
          {rows.map(({ x }) => <li key={x.slug}><a href={'#' + x.slug}>{x.ko}{x.el}</a></li>)}
        </ul>
        <div className="ft-years">
          {rows.map(({ x, y }) => (
            <article className="ft-year" id={x.slug} key={x.slug} aria-labelledby={'ft-y-' + x.idx}>
              <h3 id={'ft-y-' + x.idx}>{x.ko}{x.el} {x.hanja} 일간 · {x.image} · {y.stemStar}의 해</h3>
              <p className="ft-big">{newYear2027[x.idx].title}</p>
              <p>{newYear2027[x.idx].work}</p>
              <p className="ft-line">{newYear2027[x.idx].money}</p>
              <p>{newYear2027[x.idx].contract}</p>
            </article>
          ))}
        </div>
        <p className="il-disc">일간 하나와 그해의 간지로 낸 명리 기반 참고 정보입니다. 명리는 전통 해석이며 앞일을 맞히는 계산이 아닙니다. 중요한 결정의 근거로 쓰지 마세요.</p>
      </section>
      <section className="il-sec ft-faq" aria-labelledby="ft-faq-h">
        <h2 id="ft-faq-h" className="il-h">자주 묻는 질문</h2>
        {faq.map(x => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
      </section>
      <AdSlot />
      <section className="il-sec" aria-labelledby="ft-more-h">
        <h2 id="ft-more-h" className="il-h">이어서 볼 것</h2>
        <ul className="ft-more">
          <li><Link href="/fortune/today"><span>오늘의 운세<small>내 일간으로 보는 오늘, 내일, 이번 주</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/manse"><span>무료 만세력<small>사주 여덟 글자와 오행, 계산 근거</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/calendar"><span>운세 달력<small>손 없는 날, 음력, 절기, 일진</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/compatibility"><span>무료 궁합<small>두 사람의 일간과 일지로 보는 사이</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href={`/saeobunse/${year}`}><span>{year}년 사업운<small>사업하는 대표님은 여기서 봅니다</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/glossary"><span>명리 용어사전<small>일간, 십성, 절기 뜻</small></span><span aria-hidden="true">→</span></Link></li>
        </ul>
      </section>
    </div>
  );
}
