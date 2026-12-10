import '@/app/_components/ilgan.css';
import '../fortune.css';
// /fortune/zodiac — 띠별 오늘의 운세(2026-12-08, 낙찰사주 2.0 기획서 4단계).
// 띠(태어난 해의 지지)와 그날 일진의 지지가 어떤 사이인지로 그날의 주제와 질문을 적는다. 점수는 매기지 않는다.
// 입력이 없다. 열두 띠를 한 장에 다 보여 주고 위의 단추로 내 띠 자리로 내려간다.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { kstYmd } from '@/lib/kst';
import { dayRead, addDays } from '@/lib/fortune';
import { zodiacDay } from '@/lib/zodiac';
import ZodiacMine from './ZodiacMine';
import AdSlot from '@/app/_components/AdSlot';

// 내용은 한국 자정에 바뀐다. /fortune/today 와 같은 주기로 다시 굽는다.
// 오늘 날짜로 그리는 화면이라 요청 때마다 그린다(Cloudflare 의 정적 캐시는 빌드 시점에 멈춘다).
export const dynamic = 'force-dynamic';
const BASE = 'https://nakchalsaju.com';
const T = '띠별 오늘의 운세';
const D = '쥐띠부터 돼지띠까지 열두 띠의 오늘을 매일 적어 둡니다. 띠와 그날 일진이 합인지 충인지로 그날의 주제와 스스로 물어볼 질문을 보여 드립니다. 가입 없이 무료입니다.';
const CARD = { seal: '十二', k: '띠별 운세', t: '띠별 오늘의 운세\n열두 띠 매일', s: '주제와 질문 · 가입 없이 무료' };

export const metadata: Metadata = {
  title: { absolute: '띠별 오늘의 운세: 쥐띠부터 돼지띠까지 열두 띠 | 낙찰사주' }, description: D,
  keywords: ['띠별 운세', '띠별 오늘의 운세', '오늘의 띠별 운세', '쥐띠 운세', '소띠 운세', '호랑이띠 운세', '토끼띠 운세', '용띠 운세', '뱀띠 운세', '말띠 운세', '양띠 운세', '원숭이띠 운세', '닭띠 운세', '개띠 운세', '돼지띠 운세'],
  alternates: { canonical: '/fortune/zodiac' },
  openGraph: { title: T, description: D, url: BASE + '/fortune/zodiac', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD) },
  twitter: { card: 'summary_large_image', title: T, description: D, images: [ogCardUrl(CARD)] },
};

const FAQ: { q: string; a: string }[] = [
  { q: '1월이나 2월 초에 태어났는데 띠가 헷갈려요.', a: '명리에서는 띠가 입춘(양력 2월 4일쯤)에 바뀝니다. 입춘 전에 태어났다면 앞 해의 띠입니다. 무료 만세력에 생년월일을 넣으면 년주에서 내 띠를 바로 볼 수 있습니다.' },
  { q: '같은 띠면 모두 같은 운세인가요?', a: '띠는 태어난 해 하나만 봅니다. 그래서 크게 묶어 읽는 풀이입니다. 태어난 날까지 넣어서 보려면 오늘의 운세에서 생년월일로 보세요.' },
  { q: '좋은 날인지 나쁜 날인지는 왜 안 나오나요?', a: '그날의 주제와 스스로 물어볼 질문을 적습니다. 전통 해석을 점수로 바꾸면 실제 확률처럼 읽히기 때문입니다. 명리는 앞일을 맞히는 계산이 아닙니다.' },
  { q: '합과 충은 무슨 뜻인가요?', a: '합은 두 지지가 짝을 이루는 자리이고 충은 마주 보는 자리입니다. 전통적으로 합은 함께하는 일이 어울리는 날, 충은 자리가 움직이기 쉬운 날로 읽습니다. 좋고 나쁨을 가르는 말로 쓰지 않습니다.' },
];

const yy = (y: number) => String(y % 100).padStart(2, '0');

export default function FortuneZodiac() {
  const today = kstYmd();
  const head = dayRead(0, today);
  const rows = zodiacDay(today);
  const tomorrow = addDays(today, 1);
  const next = zodiacDay(tomorrow);
  const nextLabel = dayRead(0, tomorrow).label;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: '오늘의 운세', item: BASE + '/fortune/today' },
      { '@type': 'ListItem', position: 3, name: T, item: BASE + '/fortune/zodiac' },
    ] },
  ];
  return (
    <div className="app il-app ft-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <header className="il-hero" data-glyph="支">
        <p className="il-eye">{head.label} · 일진 {head.ganjiKo} {head.ganji}</p>
        <h1>띠별 오늘의 운세</h1>
        <p className="il-lead">내 띠와 오늘 일진이 어떤 사이인지로 그날의 주제와 스스로 물어볼 질문을 매일 적어 둡니다.</p>
      </header>
      <section className="il-sec" aria-labelledby="zd-pick-h">
        <h2 id="zd-pick-h" className="il-h">내 띠 고르기</h2>
        <ZodiacMine />
        <nav className="zd-nav" aria-label="열두 띠">
          {rows.map(r => <a key={r.idx} href={`#zd-${r.idx}`}>{r.animal}띠</a>)}
        </nav>
        <p className="ft-cap">띠는 입춘(양력 2월 4일쯤)에 바뀝니다. 그 전에 태어났다면 앞 해의 띠입니다. <Link href="/manse">무료 만세력</Link>의 년주에서 확인할 수 있습니다.</p>
      </section>
      <section className="il-sec" aria-labelledby="zd-list-h">
        <h2 id="zd-list-h" className="il-h">열두 띠의 오늘</h2>
        <ul className="ft-list zd-list">
          {rows.map(r => (
            <li key={r.idx} id={`zd-${r.idx}`}>
              <span className="n">{r.animal}띠 {r.zhi} · {r.years.map(yy).join(', ')}년생</span>
              <b>{r.head}</b>
              <p>{r.line}</p>
              <p className="zd-sky">{r.sky}</p>
              <p className="zd-ask">{r.ask}</p>
              <p className="zd-next">내일 {nextLabel} · {next[r.idx].head}</p>
            </li>
          ))}
        </ul>
        <p className="il-disc">띠 하나와 그날 일진으로 낸 명리 기반 참고 정보입니다. 명리는 전통 해석이며 앞일을 맞히는 계산이 아닙니다. 중요한 결정의 근거로 쓰지 마세요.</p>
      </section>
      <section className="il-sec ft-faq" aria-labelledby="ft-faq-h">
        <h2 id="ft-faq-h" className="il-h">자주 묻는 질문</h2>
        {FAQ.map(x => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
      </section>
      <AdSlot />
      <section className="il-sec" aria-labelledby="ft-more-h">
        <h2 id="ft-more-h" className="il-h">이어서 볼 것</h2>
        <ul className="ft-more">
          <li><Link href="/fortune/today"><span>오늘의 운세<small>생년월일로 보는 오늘, 내일, 이번 주</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/manse"><span>무료 만세력<small>사주 여덟 글자와 오행, 대운</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/fortune/2027"><span>2027년 신년운세<small>정미년 한 해와 열두 달의 주제</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/calendar"><span>운세 달력<small>손 없는 날, 음력, 절기, 일진</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/compatibility"><span>무료 궁합<small>두 사람의 일간과 일지로 보는 사이</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/glossary"><span>명리 용어사전<small>지지, 합과 충, 삼합 뜻</small></span><span aria-hidden="true">→</span></Link></li>
        </ul>
      </section>
    </div>
  );
}
