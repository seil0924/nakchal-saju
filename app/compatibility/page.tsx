import '@/app/_components/ilgan.css';
// /compatibility — 두 사람 궁합(2026-12-08, 낙찰사주 2.0 기획서 15번).
// 연인, 친구, 가족, 직장, 동업 어느 사이든 두 사람의 일간과 일지를 견준다. 점수와 결과 단정은 없다.
// 사업 상대를 깊게 보는 유료 풀이는 협정·궁합 사주(/product/gunghap)다. 주소와 내용이 다르다.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import CompatCalc from './CompatCalc';
import AdSlot from '@/app/_components/AdSlot';

const BASE = 'https://nakchalsaju.com';
const T = '무료 궁합';
const D = '두 사람의 생년월일을 넣으면 일간과 일지, 띠를 견주어 닮은 점, 다른 점, 함께 이야기해 볼 질문을 보여 드립니다. 연인, 친구, 가족, 직장, 동업 어느 사이든 볼 수 있습니다. 점수를 매기지 않습니다. 가입 없이 무료입니다.';
const CARD = { seal: '合', k: '무료 궁합', t: '두 사람의 일간으로\n보는 궁합', s: '점수 없이 닮은 점과 다른 점 · 무료' };

export const metadata: Metadata = {
  title: { absolute: '무료 궁합: 두 사람의 일간과 일지로 보는 사이 | 낙찰사주' }, description: D,
  keywords: ['무료 궁합', '사주 궁합', '궁합 보기', '일간 궁합', '띠 궁합', '연인 궁합', '친구 궁합', '동업 궁합'],
  alternates: { canonical: '/compatibility' },
  openGraph: { title: `${T}: 두 사람의 일간으로 보는 사이`, description: D, url: BASE + '/compatibility', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD) },
  twitter: { card: 'summary_large_image', title: T, description: D, images: [ogCardUrl(CARD)] },
};

const FAQ: { q: string; a: string }[] = [
  { q: '궁합 점수는 왜 없나요?', a: '닮은 점, 다른 점, 함께 이야기해 볼 질문을 적습니다. 숫자 하나로 줄이면 두 사람의 앞날을 맞힌 것처럼 읽히기 때문입니다. 명리는 관계의 결과를 알려 주는 계산이 아닙니다.' },
  { q: '무엇을 보고 풀이하나요?', a: '두 사람의 일간이 오행으로 서로 어떤 관계인지, 일지가 합인지 충인지, 한쪽에 없는 오행을 다른 쪽이 가졌는지를 봅니다. 두 사람의 띠가 육합, 삼합, 충인지도 한 줄로 적습니다. 태어난 시각은 받지 않아 년주, 월주, 일주만 씁니다.' },
  { q: '상대의 생년월일을 넣어도 되나요?', a: '상대가 직접 알려 준 경우에만 넣어 주세요. 무료 풀이는 이 기기에서 계산합니다. 유료 주문 시에만 입력 정보를 전송합니다. 주소에도 남지 않습니다.' },
  { q: '동업 상대는 어디서 더 자세히 보나요?', a: '사업 상대와의 역할과 시기를 자세히 보는 풀이는 협정·궁합 사주에 있습니다. 여기는 누구와의 사이든 가볍게 견주어 보는 무료 도구입니다.' },
];

export default function CompatibilityPage() {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: T, item: BASE + '/compatibility' },
    ] },
  ];
  return (
    <div className="app il-app cp-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <main id="main-content" tabIndex={-1}>
        <header className="il-hero" data-glyph="合">
          <p className="il-eye">가입 없이 무료 · 점수 없음</p>
          <h1>무료 궁합</h1>
          <p className="il-lead">두 사람의 생년월일로 일간과 일지를 견줍니다. 닮은 점, 다른 점, 함께 이야기해 볼 질문을 보여 드립니다.</p>
        </header>
        <section className="il-sec" aria-label="궁합 계산">
          <CompatCalc />
        </section>
        <section className="il-sec ms-faq" aria-labelledby="cp-faq-h">
          <h2 id="cp-faq-h" className="il-h">자주 묻는 질문</h2>
          {FAQ.map(x => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
        </section>
        <AdSlot />
        <section className="il-sec" aria-labelledby="cp-more-h">
          <h2 id="cp-more-h" className="il-h">이어서 볼 것</h2>
          <ul className="ms-more">
            <li><Link href="/manse"><span>무료 만세력<small>사주 여덟 글자와 오행, 대운</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/fortune/today"><span>오늘의 운세<small>내 일간으로 보는 오늘, 내일, 이번 주</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/calendar"><span>운세 달력<small>손 없는 날, 음력, 절기, 일진</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/fortune/2027"><span>2027년 신년운세<small>정미년 한 해와 열두 달</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/product/gunghap"><span>협정·궁합 사주<small>사업 상대와의 역할과 시기</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/glossary"><span>명리 용어사전<small>일간, 일지, 합과 충 뜻</small></span><span aria-hidden="true">→</span></Link></li>
          </ul>
          <p className="il-disc">일간과 일지로 낸 명리 기반 참고 정보입니다. 명리는 전통 해석이며 관계의 결과를 맞히는 계산이 아닙니다.</p>
        </section>
      </main>
    </div>
  );
}
