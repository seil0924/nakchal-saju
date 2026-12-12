import '@/app/_components/ilgan.css';
// /manse — 무료 만세력(2026-12-08, 낙찰사주 2.0 기획서 5·6번).
// 일반 이용자가 생년월일로 사주 여덟 글자를 바로 보는 첫 화면이다. 계산은 브라우저에서 하고 서버에 생년월일을 보내지 않는다.
// 규칙과 버전은 lib/rule-profile 에서 그대로 가져와 적는다. 화면 문장과 실제 계산이 따로 놀지 않게 하려는 것이다.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { ENGINE_VERSION, RULE_PROFILE, RULES } from '@/lib/rule-profile';
import ManseCalc from './ManseCalc';
import DeviceData from './DeviceData';
import AdSlot from '@/app/_components/AdSlot';

const BASE = 'https://nakchalsaju.com';
const T = '무료 만세력';
const D = '생년월일을 넣으면 사주 여덟 글자와 오행, 십성, 지장간이 바로 나옵니다. 절기 시각과 진태양시, 서머타임까지 넣어 계산하고 어떤 규칙으로 계산했는지 같이 보여 줍니다. 가입 없이 무료입니다.';
const CARD = { seal: '曆', k: '무료 만세력', t: '생년월일로 보는\n사주 여덟 글자', s: '절기·진태양시 계산 · 가입 없이 무료' };

export const metadata: Metadata = {
  title: { absolute: '무료 만세력: 생년월일로 사주 여덟 글자와 오행 바로 보기 | 낙찰사주' }, description: D,
  keywords: ['무료 만세력', '만세력', '사주 보는 법', '사주팔자', '오행', '일간', '십성', '지장간', '진태양시', '음력 양력 변환'],
  alternates: { canonical: '/manse' },
  openGraph: { title: `${T}: 사주 여덟 글자와 오행`, description: D, url: BASE + '/manse', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD) },
  twitter: { card: 'summary_large_image', title: T, description: D, images: [ogCardUrl(CARD)] },
};

const FAQ: { q: string; a: string }[] = [
  { q: '태어난 시각을 모르면 어떻게 되나요?', a: '시주를 비워 두고 년주, 월주, 일주 세 기둥만 냅니다. 임의의 시각을 넣어 채우지 않습니다. 절기가 드는 날에 태어났다면 시각에 따라 갈리는 년주와 월주를 함께 보여 줍니다.' },
  { q: '음력 생일로 넣어도 되나요?', a: '됩니다. 음력을 고르고 생일을 넣으면 양력으로 바꿔 계산하고, 바꾼 양력 날짜를 결과에 적습니다. 윤달에 태어났다면 음력 윤달을 고르세요. 한국 음력과 계산에 쓰는 표가 하루 다른 달은 결과에 따로 알려 드립니다.' },
  { q: '다른 만세력과 결과가 다릅니다.', a: '규칙이 달라서 그런 경우가 대부분입니다. 진태양시로 고치는지, 밤 11시에 날을 바꾸는지, 절기 시각을 어떻게 재는지에 따라 같은 생일도 다른 명식이 나옵니다. 이 화면이 쓰는 규칙은 아래에 모두 적어 두었습니다.' },
  { q: '넣은 생년월일은 저장되나요?', a: '서버로 보내지 않고 저장하지도 않습니다. 계산은 지금 보고 계신 브라우저 안에서 끝납니다. 결과 아래의 저장 단추를 누르면 이 기기에만 남습니다. 이 화면 아래에서 한 건씩 또는 전부 지우고, 파일로 내보낼 수 있습니다.' },
];

export default function MansePage() {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: '낙찰사주 무료 만세력', url: BASE + '/manse', applicationCategory: 'LifestyleApplication', operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' }, description: D, inLanguage: 'ko', softwareVersion: ENGINE_VERSION },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: T, item: BASE + '/manse' },
    ] },
  ];
  return (
    <div className="app il-app ms-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <main id="main-content" tabIndex={-1}>
        <header className="il-hero" data-glyph="命">
          <p className="il-eye">가입 없이 무료</p>
          <h1>무료 만세력</h1>
          <p className="il-lead">생년월일을 넣으면 사주 여덟 글자와 오행, 십성, 지장간이 바로 나옵니다. 어떤 규칙으로 계산했는지도 같이 보여 드립니다.</p>
        </header>
        <section className="il-sec" aria-label="만세력 계산">
          <ManseCalc />
        </section>
        <section className="il-sec" id="rules" aria-labelledby="ms-rules-h">
          <h2 id="ms-rules-h" className="il-h">이렇게 계산합니다</h2>
          <ul className="ms-rules">
            {RULES.map(r => <li key={r.key}><b>{r.title}</b><p>{r.rule}</p>{r.note && <small>{r.note}</small>}</li>)}
          </ul>
          <p className="ms-ver">계산 버전 {ENGINE_VERSION} · 규칙 {RULE_PROFILE}. 규칙을 바꾸면 이 번호가 바뀝니다.</p>
        </section>
        <section className="il-sec" id="saved" aria-labelledby="ms-dev-h">
          <h2 id="ms-dev-h" className="il-h">이 기기에 저장한 정보</h2>
          <DeviceData />
        </section>
        <section className="il-sec ms-faq" aria-labelledby="ms-faq-h">
          <h2 id="ms-faq-h" className="il-h">자주 묻는 질문</h2>
          {FAQ.map(x => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
        </section>
        <AdSlot />
        <section className="il-sec" aria-labelledby="ms-more-h">
          <h2 id="ms-more-h" className="il-h">이어서 볼 것</h2>
          <ul className="ms-more">
            <li><Link href="/fortune/today"><span>오늘의 운세<small>내 일간으로 보는 오늘, 내일, 이번 주</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/calendar"><span>운세 달력<small>손 없는 날, 음력, 절기, 일진</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/compatibility"><span>무료 궁합<small>두 사람의 일간과 일지로 보는 사이</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/glossary"><span>명리 용어사전<small>일간, 십성, 지장간, 대운 뜻</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/method"><span>계산 방법 자세히<small>절기와 진태양시를 재는 법</small></span><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/business"><span>대표님 사업운 한 장<small>사업을 하신다면 여기서 이어 봅니다</small></span><span aria-hidden="true">→</span></Link></li>
          </ul>
          <p className="il-disc">만세력과 십성으로 낸 명리 기반 참고 정보입니다. 명리는 전통 해석이며 앞일을 맞히는 계산이 아닙니다.</p>
        </section>
      </main>
    </div>
  );
}
