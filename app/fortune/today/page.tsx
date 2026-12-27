import FortunePicker from '../FortunePicker';
import '@/app/_components/ilgan.css';
import '../fortune.css';
// /fortune/today — 누구나 읽는 오늘의 운세(2026-12-08, 낙찰사주 2.0 기획서 11번).
// 계산은 /today(투찰 운세)와 같고 문장이 다르다. 저쪽은 입찰의 말, 여기는 일과 생활의 말이다.
// 좋은 날 나쁜 날로 점수를 매기지 않는다. 그날의 주제와 스스로 물어볼 질문을 적는다.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { kstYmd } from '@/lib/kst';
import { ILGAN } from '@/lib/ilgan';
import { dayRead } from '@/lib/fortune';
import FortuneMine from '../FortuneMine';
import AdSlot from '@/app/_components/AdSlot';

// 내용은 한국 자정에 바뀐다. 5분 주기로 다시 굽는다(계산뿐이라 비용이 거의 없다). /today 와 같은 주기다.
export const revalidate = 300;
const BASE = 'https://nakchalsaju.com';
const T = '오늘의 운세';
const D = '오늘 일진을 내 일간에 맞대어 그날의 주제와 스스로 물어볼 질문을 매일 적어 둡니다. 생년월일을 넣으면 내 일지와의 관계까지 넣어 오늘, 내일, 이번 주, 이번 달을 보여 드립니다. 가입 없이 무료입니다.';
const CARD = { seal: '今', k: '오늘의 운세', t: '오늘의 운세\n일간별로 매일', s: '주제와 질문 · 가입 없이 무료' };

export const metadata: Metadata = {
  title: { absolute: '오늘의 운세: 내 일간으로 보는 오늘·내일·이번 주 | 낙찰사주' }, description: D,
  keywords: ['오늘의 운세', '오늘 운세', '내일 운세', '이번 주 운세', '일간별 운세', '일진', '무료 운세'],
  alternates: { canonical: '/fortune/today' },
  openGraph: { title: T, description: D, url: BASE + '/fortune/today', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD) },
  twitter: { card: 'summary_large_image', title: T, description: D, images: [ogCardUrl(CARD)] },
};

const FAQ: { q: string; a: string }[] = [
  { q: '내 일간은 어떻게 아나요?', a: '태어난 날의 천간이 일간입니다. 위 칸에 생년월일을 넣으면 일간과 일지를 찾아 드립니다. 여덟 글자 전체는 무료 만세력에서 볼 수 있습니다.' },
  { q: '좋은 날인지 나쁜 날인지는 왜 안 나오나요?', a: '그날의 주제와 스스로 물어볼 질문을 적습니다. 전통 해석을 점수로 바꾸면 실제 확률처럼 읽히기 때문입니다. 명리는 앞일을 맞히는 계산이 아닙니다.' },
  { q: '같은 일간이면 모두 같은 운세인가요?', a: '아래 일간별 운세는 일간 하나만 봅니다. 생년월일을 넣으면 내 일지와 그날 일지가 마주 보는지, 짝을 이루는지까지 넣어서 보여 드립니다.' },
  { q: '넣은 생년월일은 저장되나요?', a: '무료 풀이는 이 기기에서 계산합니다. 유료 주문 시에만 입력 정보를 전송합니다. 생일 저장을 선택하면 다음에 확인 후 다시 사용할 수 있습니다.' },
];

export default function FortuneToday() {
  const today = kstYmd();
  const rows = ILGAN.map(x => ({ x, d: dayRead(x.idx, today) }));
  const first = rows[0].d;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: T, item: BASE + '/fortune/today' },
    ] },
  ];
  return (
    <div className="app il-app ft-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <header className="il-hero" data-glyph="日">
        <p className="il-eye">{first.label} · 일진 {first.ganjiKo} {first.ganji}</p>
        <h1>오늘의 운세</h1>
        <p className="il-lead">생일을 넣으면 오늘부터 한 달의 흐름까지 보여 드려요.</p>
      </header>
      <section className="il-sec" aria-label="내 생년월일로 보기">
        <FortuneMine mode="day" today={today} />
      </section>
      <section className="il-sec" aria-labelledby="ft-list-h">
        <h2 id="ft-list-h" className="il-h">일간별 오늘</h2>
        <FortunePicker label="오늘의 일간" choices={rows.map(({x})=>({id:x.slug,label:x.slug}))}>
          {rows.map(({ x, d }) => (
            <article className="ft-card" key={x.slug}>
              <span className="n">{x.ko}{x.el} {x.hanja} · {x.image} · {d.star}의 날</span>
              <b>{d.head}</b>
              <p>{d.line}</p>
            <p className="ft-ask">{d.ask}</p>
            </article>
          ))}
        </FortunePicker>
        <p className="il-disc">일간 하나와 그날 일진으로 낸 명리 기반 참고 정보입니다. 명리는 전통 해석이며 앞일을 맞히는 계산이 아닙니다. 중요한 결정의 근거로 쓰지 마세요.</p>
      </section>
      <section className="il-sec ft-faq" aria-labelledby="ft-faq-h">
        <h2 id="ft-faq-h" className="il-h">자주 묻는 질문</h2>
        {FAQ.map(x => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
      </section>
      <AdSlot />
      <details className="il-sec ft-compact">
        <summary>다른 무료 운세와 도구</summary>
        <ul className="ft-more">
          <li><Link href="/fortune/2027"><span>2027년 신년운세<small>정미년 한 해와 열두 달의 주제</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/manse"><span>무료 만세력<small>사주 여덟 글자와 오행, 계산 근거</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/calendar"><span>운세 달력<small>손 없는 날, 음력, 절기, 일진</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/compatibility"><span>무료 궁합<small>두 사람의 일간과 일지로 보는 사이</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/today"><span>오늘의 투찰 운세<small>입찰하는 대표님은 여기서 봅니다</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/fortune/zodiac"><span>띠별 오늘의 운세<small>열두 띠의 오늘을 매일</small></span><span aria-hidden="true">→</span></Link></li>
        </ul>
      </details>
    </div>
  );
}
