import ServiceShelf from '@/app/_components/ServiceShelf';
import type { Metadata } from 'next';
import Link from 'next/link';
import './home6.css';
import { GUIDES, REGIONS, INDUSTRIES } from '@/lib/seo-landings';
import { CONCEPTS } from '@/lib/seo-concepts';
import LangNudge from '@/app/_components/LangNudge';
import ReviewStrip from '@/app/_components/ReviewStrip';
import { bizFooterLine } from '@/lib/bizinfo';
import { EL_HEX } from '@/lib/preview';
import BossCard from '@/app/_components/BossCard';
import { TYCOONS, tycoonSlug } from '@/lib/tycoon';
import { tycoonFacts } from '@/lib/tycoon-facts';
import { TYPES } from '@/lib/sajang';
import { LuckyCoin } from '@/app/_components/TigerMotion';
import BrandMark from '@/app/_components/BrandMark';
import { CARD_START, FREE_START, GROUPS } from '@/lib/nav';
import { won, PRICE_OWNER } from '@/lib/constants';
import { BRAND } from '@/lib/brand';
import DayPlate from '@/app/_components/DayPlate';
import { kstYmd } from '@/lib/kst';

// 무료 도구 여섯. 칸마다 그 도구가 다루는 것을 한 글자로 적는다: 명식, 날, 띠(지지), 해, 달력, 궁합.
const TOOL_GLYPH: Record<string, string> = { '/manse': '命', '/fortune/today': '日', '/fortune/zodiac': '支', '/fortune/2027': '年', '/calendar': '曆', '/compatibility': '合' };

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    languages: { 'ko-KR': '/', 'en': '/en/bazi', 'zh-Hant': '/zh/bazi', 'x-default': '/en/bazi' },
    types: { 'application/rss+xml': [{ url: '/rss.xml', title: '낙찰사주 칼럼' }] },
  },
};
// 공개 후기는 등록 즉시 갱신하며, 10분 주기로도 갱신한다.
export const revalidate = 600;
// 홈 첫 화면에 얼굴로 세우는 거장 여덟. 국내 창업주를 앞에 둔다(관리자 조회수에서 많이 읽힌 순서를 참고했다).
const FACES = ['정주영', '이병철', '스티브 잡스', '코코 샤넬', '이건희', '존 록펠러', '월트 디즈니', '마쓰시타 고노스케'];
const TYPE_ORDER = ['bi', 'sik', 'jae', 'gwan', 'in'] as const;
const decisions = [
  ['사업운', '첫 상품, 무엇으로 시작할까?', '내 강점에 맞는 업종과 첫 고객의 반응을 살피는 법', '/reading?cat=daepyo&from=home&q=card-business'],
  ['금전운', '매출은 느는데 왜 돈이 안 남을까?', '마지막 거래부터 되짚는 숨은 비용과 정산 조건', '/reading?cat=daepyo&from=home&q=card-money'],
  ['계약운', '서명 전, 딱 한 가지 더 묻는다면?', '견적부터 검수까지 거래처와 맞춰 둘 조건', '/reading?cat=daepyo&from=home&q=card-contract'],
  ['동업운', '친한 사이일수록 미리 정할 일은?', '결정권과 책임을 나누는 대화 예시', '/reading?cat=daepyo&from=home&q=card-partner'],
];

export default function Home() {
  const total = TYCOONS.length;
  const tools = GROUPS.find(g => g.key === 'free')?.items ?? [];

  const faces = FACES.map(n => TYCOONS.find(t => t.name === n)).filter((t): t is NonNullable<typeof t> => !!t).map(t => ({ t, f: tycoonFacts(t) }));
  return (
    <div className="app home6" id="home">
      <LangNudge />
      <header className="h6-top">
        <a href="/#home" className="h6-brand" aria-label="낙찰사주 홈"><BrandMark size={40} /><span>낙찰사주</span></a>
        <Link href="/ceo" className="h6-challenge"><LuckyCoin />닮은 사업가 찾기</Link>
        <Link href="/more" className="h6-menu" aria-label="전체 메뉴">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </Link>
      </header>
      <main id="main-content" tabIndex={-1}>
      <section className="h6-intro" aria-labelledby="h6-title">
        <h1 className="tiger-title" id="h6-title">사장님, 오늘 운 어때요? 사업운·금전운·계약운·동업운 무료 풀이</h1>
        <BossCard total={total} />
      </section>
      <nav className="home-index" aria-label="서비스별 바로가기">
        <a href="#h6-when">무료 풀이</a><a href="#h6-faces">사업가 비교</a><a href="#paid-services">유료 서비스</a>
      </nav>
      <section className="h6-sec h6-gray h6-owner" aria-labelledby="h6-when">
        <span className="home-tag">무료 미리보기</span>
        <div className="h6-section-head"><h2 id="h6-when" className="h6-h">요즘 어떤 결정이 어려우세요?</h2><Link href="/samples?product=daepyo#sample-report">리포트 예시 →</Link></div>
        <ol className="h6-types h6-whens">
          {decisions.map(([label,q,desc,url]) => <li key={label}><Link href={url}><small>{label} →</small><b>{q}</b><p>{desc}</p></Link></li>)}
        </ol>
        <p className="h6-note">기본 풀이와 한 대목은 무료예요. 대표 사주 한 건에 네 가지 주제의 상세 풀이가 모두 들어 있어요. <b>{won(PRICE_OWNER)} · 1회 결제</b></p>
      </section>
      <section className="h6-day" aria-label="오늘 일진과 무료 도구">
        <div><span className="home-tag">무료 도구</span><h2 className="h6-h">오늘의 흐름과 만세력</h2></div>
        <DayPlate ymd={kstYmd()} />
        <nav className="h6-tools" aria-label="무료 도구">
          {tools.map(n => <Link key={n.href} href={n.href}><b aria-hidden="true">{TOOL_GLYPH[n.href]}</b><span>{n.label}</span></Link>)}
        </nav>
      </section>
      <nav className="h6-intro-links" aria-label="낙찰사주 이용 안내">
        <Link href={FREE_START.href}>오늘의 투찰 택일 보기</Link>
        <Link href="/business">대표님 사업운 한 장 보기</Link>
        <Link href="/about">서비스 소개</Link>
      </nav>

      <section className="h6-sec h6-gray" aria-labelledby="h6-types">
        <span className="home-tag">무료 성향 테스트</span>
        <h2 id="h6-types" className="h6-h">다섯 가지 대표 유형</h2>
        <ol className="h6-types">
          {TYPE_ORDER.map(k => <li key={k}><b>{TYPES[k].name}</b><p>{TYPES[k].one}</p></li>)}
        </ol>
        <Link className="h6-cta" href={CARD_START.href}>나는 어느 쪽인지 보기<span aria-hidden="true">→</span></Link>
      </section>
      <section className="h6-sec" aria-labelledby="h6-faces">
        <span className="home-tag">무료 사업가 비교</span>
        <div className="h6-section-head"><h2 id="h6-faces" className="h6-h">나와 사주가 닮은 사업가는?</h2><Link href="/ceo">{total}인 전체 보기 →</Link></div>
        <ul className="h6-faces">
          {faces.map(({ t, f }) => (
            <li key={t.name}>
              <Link href={'/ceo/' + encodeURIComponent(tycoonSlug(t.name))}>
                <b style={{ background: EL_HEX[f.el] }}>{f.pills}</b>
                <span><strong>{t.name}</strong><small>{f.type} · {t.co.split(' · ')[0]}</small></span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="h6-note">공개된 출생일로 세운 명식입니다. 태어난 시간은 알려지지 않아 넣지 않았습니다.</p>
      </section>
      <ServiceShelf />
      <section className="h6-sec" aria-labelledby="h6-purpose">
        <div className="h6-section-head"><h2 id="h6-purpose" className="h6-h">분야별 서비스 찾기</h2><Link href="/more">전체 메뉴 →</Link></div>
        <div className="h6-purposes">
          {GROUPS.filter(g => g.key !== 'light' && g.key !== 'boss' && g.key !== 'free').map(g => (
            <section key={g.key} className="h6-purpose" aria-labelledby={'h6-' + g.key}>
              <span className="h6-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={g.items[0].d} /></svg></span>
              <h3 id={'h6-' + g.key}>{g.title}</h3><p>{g.sub}</p>
              <ul>{g.items.slice(0, 2).map(n => <li key={n.href}><Link href={n.href}>{n.label}<span aria-hidden="true">→</span></Link></li>)}</ul>
              <Link className="h6-group-more" href={'/more#' + g.key}>이 분야 전체 보기 →</Link>
            </section>
          ))}
        </div>
      </section>
      <ReviewStrip />
      <section className="h6-sec h6-faq" aria-labelledby="h6-faq">
        <h2 id="h6-faq" className="h6-h">시작 전에 궁금한 점</h2>
        <details><summary>낙찰사주는 어떤 서비스인가요?</summary><p>{BRAND.description} 나인굿즈가 운영하며, 이 홈페이지에서 무료 결과 확인과 리포트 구매·다시 보기를 이용할 수 있습니다. <Link href="/about">운영 정보와 공식 채널 보기</Link></p></details>
        <details><summary>대표 카드는 무료인가요?</summary><p>네. 가입 없이 사업운·금전운·계약운·동업운 네 가지를 모두 볼 수 있어요. 오행 분포와 대표 유형, 나와 닮은 거장, 투찰 일정도 무료예요. 강점과 주의점을 길게 풀어 주는 대표 사주 리포트는 무료 결과를 본 뒤 구매를 선택할 수 있습니다. <Link href="/pricing">이용안내·요금 보기</Link></p></details>
        <details><summary>입찰 담당 직원이 대표님 생일로 뽑아도 되나요?</summary><p>됩니다. ‘내 운세 무료로 보기’를 누른 뒤 ‘우리 대표님 생일로’를 고르고 대표님 생년월일을 넣으세요. 결과는 ‘대표님께 보내기’로 전할 수 있습니다. 입력 전 대표님의 동의를 받아 주세요.</p></details>
        <details><summary>닮은 거장은 어떻게 고르나요?</summary><p>일간 오행, 음양, 가장 강한 기운과 약한 기운, 주도하는 십성, 신살까지 여섯 가지를 거장 {total}인의 명식과 하나씩 견줍니다. 태어난 시간을 뺀 여섯 글자를 양쪽에 적용하고, 같은 수만큼 겹치면 오행 개수가 더 비슷한 사람을 먼저 보여 드립니다. 재미로 보는 유형 비교이며 같은 성과를 뜻하지 않습니다. <Link href="/ceo">닮은 CEO 자세히 보기</Link></p></details>
        <details><summary>태어난 시간을 몰라도 되나요?</summary><p>대표 카드는 생년월일만 입력해도 됩니다. 시간을 아시면 시주까지 포함해서 풀이합니다. 리포트를 볼 때 시간을 모르면 입력 화면에서 ‘모름’을 선택하세요. 시간에 따라 달라지는 해석에는 제한이 있습니다.</p></details>
        <details><summary>사정률이나 낙찰을 예측하나요?</summary><p>사정률이나 낙찰 확률을 예측하지 않습니다. 생년월일과 날짜를 명리 기준으로 해석하는 참고 정보이며, 투찰금액 산정 근거가 아닙니다. 실제 입찰은 공고와 마감 시간을 우선해 판단하세요. <Link href="/method">계산 방법 보기</Link></p></details>
        <div className="h6-help"><Link href="/pricing#steps">처음 이용하는 방법 →</Link><Link href="/faq">자주 묻는 질문 더 보기 →</Link><Link href="/contact">문의하기 →</Link></div>
      </section>
      <section className="h6-sec h6-close" aria-labelledby="h6-ready">
        <a href="/#home" aria-label="낙찰사주 홈"><BrandMark size={60} /></a><h2 id="h6-ready" className="h6-h">나의 대표 유형이 궁금하다면</h2>
        <p>생년월일만 있으면 무료로 볼 수 있어요.</p>
        <Link className="h6-cta" href={CARD_START.href}>{CARD_START.label}<span aria-hidden="true">→</span></Link>
      </section>
      <section className="h6-sec h6-resources" aria-label="더 읽을거리">
        <details><summary>입찰 사주 가이드·용어사전</summary><nav className="h6-chips" aria-label="입찰 사주 가이드">
          {GUIDES.map(g => <Link key={g.slug} href={'/guide/' + g.slug}>{g.keywords[0]}</Link>)}
          {REGIONS.map(r => <Link key={r.slug} href={'/region/' + r.slug}>{r.name} 입찰</Link>)}
          {INDUSTRIES.map(x => <Link key={x.slug} href={'/industry/' + x.slug}>{x.name}</Link>)}
          <Link href="/glossary">용어사전</Link><Link href="/method">계산 방법</Link>
        </nav></details>
        <details><summary>사주 개념 알아보기</summary><nav className="h6-chips" aria-label="사주 개념">
          {CONCEPTS.map(c => <Link key={c.slug} href={'/saju/' + c.slug}>{c.label}</Link>)}
        </nav></details>
      </section>
      </main>
      <footer className="h6-foot">
        <p><b>낙찰사주</b> · 기업 대표와 예비 창업자를 위한 사주명리 서비스</p>
        <p className="h6-flinks"><Link href="/about">서비스 소개·운영 정보</Link><a href={BRAND.blog} rel="me">낙찰사주 공식 네이버 블로그</a><Link href="/contact">고객센터</Link></p>
        <p>명리 기반 참고 정보입니다. 사업 성과를 약속하지 않으며 투찰금액 산정 근거가 아닙니다.</p>
        <p className="h6-flinks"><Link href="/terms">이용약관</Link><Link href="/privacy">개인정보처리방침</Link><Link href="/refund">청약철회·환불</Link><Link href="/pricing">이용안내·요금</Link></p>
        <p className="h6-biz">{bizFooterLine()}</p>
      </footer>
    </div>
  );
}
