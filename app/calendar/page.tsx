import '@/app/_components/ilgan.css';
import './calendar.css';
// /calendar — 운세 달력과 손 없는 날(2026-12-08, 낙찰사주 2.0 기획서 14번).
// 달마다 한국 음력, 일진, 절기, 공휴일, 손 없는 날을 한 장에 보여 준다. 이번 달 목록은 서버에서 글로도 적어 둔다.
// 손 없는 날은 전통 풍습으로만 다룬다. 그날을 고르면 일이 잘된다고 쓰지 않는다.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { kstYmd } from '@/lib/kst';
import { calMonth, lunarText } from '@/lib/calendar';
import CalendarView from './CalendarView';
import AdSlot from '@/app/_components/AdSlot';

// 오늘 날짜로 그리는 화면이라 요청 때마다 그린다(Cloudflare 의 정적 캐시는 빌드 시점에 멈춘다).
export const dynamic = 'force-dynamic';
const BASE = 'https://nakchalsaju.com';
const T = '운세 달력';
const D = '달마다 음력 날짜, 일진, 24절기, 공휴일, 손 없는 날을 한 장에 보여 드립니다. 한국 음력 기준입니다. 날짜를 누르면 그날의 음력과 일진을 볼 수 있습니다. 가입 없이 무료입니다.';
const CARD = { seal: '曆', k: '운세 달력', t: '손 없는 날과\n음력·절기 달력', s: '한국 음력 기준 · 가입 없이 무료' };

export const metadata: Metadata = {
  title: { absolute: '운세 달력: 손 없는 날, 음력, 절기, 일진 한 장에 | 낙찰사주' }, description: D,
  keywords: ['손 없는 날', '손없는날', '음력 달력', '24절기', '일진 달력', '이사 날짜', '운세 달력'],
  alternates: { canonical: '/calendar' },
  openGraph: { title: `${T}: 손 없는 날과 음력·절기`, description: D, url: BASE + '/calendar', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD) },
  twitter: { card: 'summary_large_image', title: T, description: D, images: [ogCardUrl(CARD)] },
};

const FAQ: { q: string; a: string }[] = [
  { q: '손 없는 날은 어떻게 정하나요?', a: '음력 날짜의 끝자리가 9와 0인 날입니다. 음력 9일, 10일, 19일, 20일, 29일, 30일이 해당합니다. 예부터 이사나 큰일을 이날에 맞추던 풍습에서 나온 말입니다.' },
  { q: '손 없는 날에 이사하면 좋은가요?', a: '전통 풍습이며 그날을 고른다고 일이 잘된다는 근거는 없습니다. 실제 날짜는 이사 비용, 일정, 가족 사정을 먼저 보고 정하세요. 손 없는 날은 이사 수요가 몰려 비용이 오르기도 합니다.' },
  { q: '다른 달력과 음력 날짜가 하루 다릅니다.', a: '이 달력은 한국 표준시로 초하루를 정한 한국 음력입니다. 중국 표준시 기준 표를 쓰는 달력과는 2027년 음력 1월처럼 하루 다른 달이 있습니다.' },
  { q: '절기 날짜는 어떻게 구하나요?', a: '태양 황경이 15도 눈금을 넘는 순간이 한국 시각으로 드는 날을 계산합니다. 발표된 절기 시각과 15분 안에서 맞습니다. 자정 가까이 드는 절기는 달력마다 하루 다를 수 있습니다.' },
];

export default function CalendarPage() {
  const today = kstYmd();
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const mon = calMonth(y, m);
  const sons = mon.days.filter(d => d.son);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: T, item: BASE + '/calendar' },
    ] },
  ];
  return (
    <div className="app il-app cal-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <header className="il-hero" data-glyph="曆">
        <p className="il-eye">한국 음력 기준 · 가입 없이 무료</p>
        <h1>운세 달력</h1>
        <p className="il-lead">달마다 음력 날짜, 일진, 절기, 공휴일, 손 없는 날을 한 장에 보여 드립니다. {y}년 {m}월 손 없는 날은 {sons.map(d => `${d.d}일`).join(', ')}입니다.</p>
      </header>
      <section className="il-sec" aria-label="달력">
        <CalendarView today={today} />
        {/* 스크립트가 꺼져 있거나 검색 로봇이 읽을 때를 위한 이번 달 목록 */}
        <noscript>
          <ul>{sons.map(d => <li key={d.ymd}>{m}월 {d.d}일({d.dowKo}) {lunarText(d.lunar)} 손 없는 날</li>)}</ul>
        </noscript>
      </section>
      <section className="il-sec cal-faq" aria-labelledby="cal-faq-h">
        <h2 id="cal-faq-h" className="il-h">자주 묻는 질문</h2>
        {FAQ.map(x => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
      </section>
      <AdSlot />
      <section className="il-sec" aria-labelledby="cal-more-h">
        <h2 id="cal-more-h" className="il-h">이어서 볼 것</h2>
        <ul className="cal-more">
          <li><Link href="/fortune/today"><span>오늘의 운세<small>내 일간으로 보는 오늘, 내일, 이번 주</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/manse"><span>무료 만세력<small>사주 여덟 글자와 오행, 계산 근거</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/compatibility"><span>무료 궁합<small>두 사람의 일간과 일지로 보는 사이</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/glossary"><span>명리 용어사전<small>일진, 절기, 손 없는 날 뜻</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/taekil"><span>개업·계약 택일<small>건제십이신으로 고르는 날</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/fortune/2027"><span>2027년 신년운세<small>정미년 한 해와 열두 달</small></span><span aria-hidden="true">→</span></Link></li>
        </ul>
        <p className="il-disc">음력, 일진, 절기는 계산한 값입니다. 손 없는 날은 전통 풍습이며 그날의 결과를 뜻하지 않습니다. 관공서 공휴일은 정부 발표에 따라 바뀔 수 있습니다.</p>
      </section>
    </div>
  );
}
