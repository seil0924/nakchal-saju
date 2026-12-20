import '@/app/_components/ilgan.css';
import '../fortune.css';
// /fortune/2027 — 누구나 읽는 신년운세(2026-12-08, 낙찰사주 2.0 기획서 12번).
// 계산은 /saeobunse/2027(사업운)과 같고 문장이 다르다. 해마다 FORTUNE_YEARS 에 한 해씩 더한다. 지난 해 주소는 그대로 둔다.
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllColumnSlugs } from '@/lib/column';
import { PRICE_NEWYEAR, won } from '@/lib/constants';
import {newYear2027,yearScenes} from '@/lib/new-year-2027';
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
export const dynamic = 'force-dynamic';
const BASE = 'https://nakchalsaju.com';

export function generateMetadata({ params }: { params: { year: string } }): Metadata {
  const year = Number(params.year);
  if (!FORTUNE_YEARS.includes(year)) return { title: '신년운세' };
  const y = yearRead(0, year);
  const t = `${year}년 신년운세 무료 풀이 | ${y.ganjiKo}년 사업운·금전운·계약운`;
  const d = `${year}년 ${y.ganjiKo}년(${y.name})이 내 일간에게 어떤 해인지, 2026년과 달라지는 사업운과 금전운, 계약에서 주의할 점을 알아보세요. 내 생년월일로 1~12월을 무료로 풀어 드립니다.`;
  const card = { seal: y.ganji[0], k: `${year} 신년운세`, t: `${year}년 ${y.ganjiKo}년\n신년운세`, s: '한 해의 주제와 열두 달 · 무료' };
  return {
    title: { absolute: `${t} · 낙찰사주` }, description: d,
    keywords: [`${year} 신년운세`, `${year}년 운세`, `${y.ganjiKo}년 운세`, '신년운세', '일간별 운세', '무료 신년운세'],
    alternates: { canonical: `/fortune/${year}` },
    openGraph: { title: t, description: d, url: `${BASE}/fortune/${year}`, type: 'article', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(card) },
    twitter: { card: 'summary_large_image', title: t, description: d, images: [ogCardUrl(card)] },
  };
}

export default function FortuneYear({ params }: { params: { year: string } }) {
  const year = Number(params.year);
  if (String(year)!==params.year || !FORTUNE_YEARS.includes(year)) return notFound();
  const rows = ILGAN.map(x => ({ x, y: yearRead(x.idx, year) }));
  const y0 = rows[0].y;
  const published=new Set(getAllColumnSlugs());
  const series=['gapmok','eulmok','byeonghwa','jeonghwa','muto','gito','gyeonggeum','singeum','imsu','gyesu'].map(name=>'2027-'+name+'-daepyo');
  const faq = [
    {q:'2027년 신년운세는 어디까지 무료인가요?',a:`한 해의 주제와 일간별 1~12월 운세, 내 원국으로 풀어 본 한 달 예시까지 무료입니다. 네 분기와 매달 내 사주가 어떻게 만나는지, 계약·수금·동업·채용까지 다룬 개인 보고서는 ${won(PRICE_NEWYEAR)}에 한 번 구매할 수 있습니다.`},
    {q:'2027년에는 돈과 계약을 몇 월에 살피나요?',a:'일간에 따라 달라요. 무토는 3월 경칩 뒤에 정재, 5월 입하 뒤에 정관이 월간에 옵니다. 정해진 돈과 계약 조건을 돌아보는 단서로 읽습니다. 날짜는 입금이나 계약 성사를 보장하지 않습니다.'},
    { q: `${year}년 운세는 언제부터인가요?`, a: `명리에서 해는 입춘에 바뀝니다. ${year}년 ${y0.ganjiKo}년은 ${y0.start}에 시작합니다. 그 전까지는 아직 지난해의 흐름으로 봅니다.` },
    { q: '내 일간은 어떻게 아나요?', a: '태어난 날의 천간이 일간입니다. 위 칸에 생년월일을 넣으면 일간을 찾아 그 일간의 한 해를 바로 보여 드립니다.' },
    { q: '띠로 보는 운세와 무엇이 다른가요?', a: '띠는 태어난 해의 지지 하나를 봅니다. 여기서는 태어난 날의 천간인 일간을 기준으로, 그해의 천간과 지지가 나에게 무슨 별인지를 봅니다. 같은 띠라도 일간이 다르면 다르게 읽습니다.' },
    { q: '이대로 되나요?', a: '명리는 전통 해석이며 앞일을 맞히는 계산이 아닙니다. 한 해의 주제를 미리 생각해 보는 참고로 쓰시고, 중요한 결정의 근거로 삼지 마세요.' },
  ];
  const ld = [
    {'@context':'https://schema.org','@type':'WebPage',name:'2027년 신년운세 무료 풀이',
      url:BASE+'/fortune/2027',inLanguage:'ko-KR',isAccessibleForFree:true,
      description:'정미년 열 가지 일간의 사업운·금전운·계약운과 1월부터 12월까지의 절기별 운세',
      publisher:{'@type':'Organization',name:'낙찰사주',url:BASE}},
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '낙찰사주', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: `${year}년 신년운세`, item: `${BASE}/fortune/${year}` },
    ] },
  ];
  return (
    <div className="app il-app ft-app ny-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <header className="ny-hero">
        <div className="ny-top">
          <div><p>정미년 丁未年 · 붉은 양의 해</p><h1>{year}년 신년운세</h1></div>
          <img src="/tiger/red-sheep.svg" width="190" height="152" alt="복주머니를 안은 붉은 양" />
        </div>
        <div className="ny-start">
          <h2>2027년에는 기다리던 계약이 풀릴까요?</h2>
          <p>2026년 병오년에는 위아래로 불이 겹쳤습니다. 2027년에는 등불 같은 정화 아래에 열기를 품은 흙, 미토가 옵니다.</p>
          <p>갑목에게는 내 제안에 값이 붙는 과정이, 무토에게는 함께 따낸 일에서 내 몫을 정하는 과정이 두드러집니다. 내게 들어오는 두 기운은 무엇일까요?</p>
          <a href="#my-fortune">내 2027년 운세 무료로 보기 ↓</a>
          <a href="#ft-years-h">생년월일 없이 일간별로 읽기</a>
        </div>
      </header>
      <section id="my-fortune" className="il-sec" aria-label="내 생년월일로 보기">
        <FortuneMine mode="year" year={year} today={kstYmd()} />
      </section>
      <section className="il-sec ny-calendar" aria-labelledby="seasons-title">
        <h2 id="seasons-title" className="il-h">2027년, 네 번의 갈림길</h2>
        <dl className="ny-seasons">
          <div><dt>2월 4일 입춘 · 새 거래</dt><dd>1월에 보낸 견적이 아직 답을 기다린다면, 입춘에 열린 임인월을 다시 말을 걸 계기로 삼아 보세요. “예산과 납기 중에 어느 쪽이 더 걸리셨어요?”라고 물어보는 겁니다.</dd></div>
          <div><dt>7월 7일 소서 · 동업과 분담</dt><dd>해도 정미, 달도 정미입니다. 나누기로 한 건 매출이었나요, 경비를 뺀 이익이었나요? 처음 합의한 날의 메시지를 다시 읽어 보세요.</dd></div>
          <div><dt>9월 8일 백로 · 돈이 남는 일</dt><dd>기유월, 여름에 땀 흘린 일이 얼마로 돌아왔는지 계산할 때입니다. 가장 많이 팔린 것과 내 하루 일당이 가장 높았던 것이 서로 다를 수 있어요.</dd></div>
          <div><dt>11월 8일 입동 · 재계약</dt><dd>신해월에는 다음 해까지 잇고 싶은 인연을 떠올려 보세요. 단가를 먼저 꺼내기 어렵다면 “올해 저희가 해 드린 일 중 내년에도 꼭 필요한 게 있으세요?”로 시작해 봅니다.</dd></div>
        </dl>
        <Link className="ny-jump" href="/column/2027-jeongminyeon-saeopun">2026년과 2027년, 내 일간에서 달라지는 점 →</Link>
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
              <p className="ft-big">{yearScenes[x.idx][0]}</p>
              <p>{yearScenes[x.idx][1]}</p>
              <p>{newYear2027[x.idx].work}</p>
              <p className="ft-line">{newYear2027[x.idx].money}</p>
              <p>{newYear2027[x.idx].contract}</p>
              {published.has(series[x.idx]) && <Link className="ny-jump" href={'/column/'+series[x.idx]}>{x.slug} 대표의 2027년 이야기 읽기 →</Link>}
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
