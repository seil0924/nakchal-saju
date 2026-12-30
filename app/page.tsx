import TigerHeader from './_components/TigerHeader';
import {publicPassages} from '@/lib/owner-consult';
import ServiceShelf from '@/app/_components/ServiceShelf';
import type { Metadata } from 'next';
import Link from 'next/link';
import MenuLink from '@/app/_components/MenuLink';
import './home6.css';
import { GUIDES, REGIONS, INDUSTRIES } from '@/lib/seo-landings';
import { CONCEPTS } from '@/lib/seo-concepts';
import LangNudge from '@/app/_components/LangNudge';
import {listPublicReviews} from '@/lib/reviews-db';
import ReviewStrip from '@/app/_components/ReviewStrip';
import { bizFooterLine } from '@/lib/bizinfo';
import BossCard, { FounderShortcut } from '@/app/_components/BossCard';
import { TYCOONS, tycoonSlug } from '@/lib/tycoon';
import { tycoonFacts } from '@/lib/tycoon-facts';
import { TYPES } from '@/lib/sajang';
import { FREE_START, GROUPS } from '@/lib/nav';
import {PRICE_MYEONGDANG_TOP,PRICE_OWNER,won} from '@/lib/constants';
import { BRAND } from '@/lib/brand';
import DayPlate from '@/app/_components/DayPlate';
import { kstYmd } from '@/lib/kst';

// 무료 도구마다 주제를 한 글자로 적는다.
const TOOL_GLYPH: Record<string, string> = { '/manse': '命', '/fortune/today': '日', '/fortune/zodiac': '支', '/fortune/2027': '年', '/calendar': '曆', '/compatibility': '合' };

export const metadata: Metadata = {
  keywords:['2027년 신년운세','2027년 운세','정미년 사업운','금전운','계약운','대표 사주','닮은 사업가','낙찰사주'],
  alternates: {
    canonical: '/',
    languages: { 'ko-KR': '/', 'en': '/en/bazi', 'zh-Hant': '/zh/bazi', 'x-default': '/en/bazi' },
    types: { 'application/rss+xml': [{ url: '/rss.xml', title: '낙찰사주 칼럼' }] },
  },
};
// 공개 후기는 등록 즉시 갱신하며, 10분 주기로도 갱신한다.
export const revalidate = 600;
// 대표 유형과 사업가 명식을 펼쳤을 때 보여 줄 여덟 명.
const FACES = ['정주영', '이병철', '스티브 잡스', '코코 샤넬', '이건희', '존 록펠러', '월트 디즈니', '마쓰시타 고노스케'];
const TYPE_ORDER = ['bi', 'sik', 'jae', 'gwan', 'in'] as const;
export default async function Home() {
  const [{rows},{rows:[review]}]=await Promise.all([listPublicReviews(12,true),listPublicReviews(1,true,['daepyo'])]);
  const total = TYCOONS.length;
  const tools = GROUPS.find(g => g.key === 'free')?.items.filter(n=>n.href!=='/myeongdang') ?? [];

  const faces = FACES.map(n => TYCOONS.find(t => t.name === n)).filter((t): t is NonNullable<typeof t> => !!t).map(t => ({ t, f: tycoonFacts(t) }));
  return (
    <div className="app home6 h6-main" id="home">
      <LangNudge />
      <TigerHeader home/>
      <main id="main-content" tabIndex={-1}>
      <section className="h6-intro" aria-labelledby="h6-title">
        <h1 className="tiger-title" id="h6-title">사장님, 뭐가 마음에 걸리세요? 2027년 신년운세와 사업운·금전운·계약운·동업운 무료 풀이</h1>
        <BossCard review={review} total={total} passages={publicPassages()} />
      </section>
      <div className="h6-browse">
        <nav className="h6-fast" aria-label="사장님을 위한 바로가기">
          <FounderShortcut total={total} />
          <MenuLink className="h6-cta" href="/myeongdang"><b>개운 명당 지도</b><small>맞춤 2·3위 무료 · 1위 {won(PRICE_MYEONGDANG_TOP)}</small></MenuLink>
          <Link href="/column"><b>사장님 이야기</b><small>사업운 칼럼</small></Link>
          <Link href="/more"><b>전체 메뉴</b><small>회사 사주 · 동업 · 택일</small></Link>
        </nav>
        <details><summary>오늘의 운세와 무료 만세력</summary>
          <section className="h6-day" aria-label="오늘 일진과 무료 도구">
            <DayPlate ymd={kstYmd()} />
            <nav className="h6-tools" aria-label="무료 도구">
              {tools.map(n => <MenuLink key={n.href} href={n.href}><b aria-hidden="true">{TOOL_GLYPH[n.href]}</b><span>{n.label}</span></MenuLink>)}
            </nav>
          </section>
          <nav className="h6-intro-links" aria-label="낙찰사주 이용 안내">
            <Link href={FREE_START.href}>투찰 택일</Link>
            <Link href="/business">사업운 한 장</Link>
            <Link href="/about">서비스 소개</Link>
          </nav>

        </details>
        <details><summary>2027년 사업운과 일간별 이야기</summary>
          <section className="h6-sec h6-year-story" aria-labelledby="h6-year">
            <span className="home-tag">2027년 정미년</span>
            <h2 id="h6-year" className="h6-h">2027년엔 일한 만큼 남을까요?</h2>
            <p>병오년의 두 불 중 하나가 정미년에는 흙으로 바뀝니다. 똑같이 큰 주문을 받아도 누구는 내 기술에 값을 매기는 일이, 누구는 함께 일한 사람과 내 몫을 정하는 일이 먼저 떠오릅니다.</p>
            <div>
              <Link href="/column/2027-gapmok-daepyo"><b>갑목 · 계약운</b>제안은 내 걸 썼는데 계약은 다른 데 줬어요 <span aria-hidden="true">→</span></Link>
              <Link href="/column/2027-muto-daepyo"><b>무토 · 금전운</b>내 실적으로 딴 일인데 내 몫부터 줄었어요 <span aria-hidden="true">→</span></Link>
            </div>
            <Link className="h6-cta" href="/fortune/2027#my-fortune">내 일간과 열두 달 무료로 보기 <span aria-hidden="true">→</span></Link>
            <Link className="h6-year-essay" href="/column/2027-jeongminyeon-saeopun">생년월일 없이 열 가지 일간 이야기 읽기 →</Link>
          </section>
        </details>
        <details><summary>대표 유형과 사업가 명식</summary>
          <section className="h6-sec h6-gray" aria-labelledby="h6-types">
            <span className="home-tag">무료 성향 테스트</span>
            <h2 id="h6-types" className="h6-h">다섯 가지 대표 유형</h2>
            <ol className="h6-types">
              {TYPE_ORDER.map(k => <li key={k}><b>{TYPES[k].name}</b><p>{TYPES[k].one}</p></li>)}
            </ol>
            <Link className="h6-cta" href="/sajang">나는 어느 쪽인지 보기<span aria-hidden="true">→</span></Link>
          </section>
          <section className="h6-sec" aria-labelledby="h6-faces">
            <span className="home-tag">무료 사업가 비교</span>
            <div className="h6-section-head"><h2 id="h6-faces" className="h6-h">나와 사주가 닮은 사업가는?</h2><Link href="/ceo">{total}인 전체 보기 →</Link></div>
            <ul className="h6-faces">
              {faces.map(({ t, f }) => (
                <li key={t.name}>
                  <Link href={'/ceo/' + encodeURIComponent(tycoonSlug(t.name))}>
                    <b data-ink={f.el}>{f.pills}</b>
                    <span><strong>{t.name}</strong><small>{f.type} · {t.co.split(' · ')[0]}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="h6-note">공개된 출생일로 세운 명식입니다. 태어난 시간은 알려지지 않아 넣지 않았습니다.</p>
          </section>
        </details>
        <details><summary>유료 풀이와 가격</summary>
          <ServiceShelf compact />
          <ReviewStrip rows={rows.filter(row=>row.verifiedBuyer)}/>
        </details>
        <details><summary>처음 이용하는 분께</summary>
          <section className="h6-sec h6-faq" aria-labelledby="h6-faq">
            <h2 id="h6-faq" className="h6-h">시작 전에 궁금한 점</h2>
            <details><summary>낙찰사주는 어떤 서비스인가요?</summary><p>{BRAND.description} 나인굿즈가 운영하며, 이 홈페이지에서 무료 결과 확인과 리포트 구매·다시 보기를 이용할 수 있습니다. <Link href="/about">운영 정보와 공식 채널 보기</Link></p></details>
            <details><summary>기본 사주 풀이는 무료인가요?</summary><p>네. 홈에서 일곱 고민 중 하나를 고르면 기본 풀이를 무료로 읽을 수 있어요. 생년월일을 다시 입력하지 않고 다른 고민도 무료로 바꿔 볼 수 있습니다. 더 깊이 읽고 싶다면 대표 사주 10년({won(PRICE_OWNER)})에서 일곱 고민의 상세 풀이와 열 해의 재물운을 함께 보세요. 결제 전에는 대운을 계산할 성별이 필요합니다. <Link href="/pricing">이용안내·요금 보기</Link></p></details>
            <details><summary>입찰 담당 직원이 대표님 생일로 뽑아도 되나요?</summary><p>대표님에게 동의를 받은 뒤 홈에서 고민을 누르고 ‘우리 대표님 생일로’를 고르세요. 현직 대표로 맞춰집니다. 공유 버튼으로는 무료 테스트 링크만 보내며, 대표님의 생년월일과 풀이 원문은 보내지 않습니다.</p></details>
            <details><summary>닮은 사업가는 어떻게 고르나요?</summary><p>일간 오행, 음양, 가장 강한 기운과 약한 기운, 주도하는 십성, 신살까지 여섯 가지를 거장 {total}인의 명식과 하나씩 견줍니다. 태어난 시간을 뺀 여섯 글자를 양쪽에 적용하고, 같은 수만큼 겹치면 오행 개수가 더 비슷한 사람을 먼저 보여 드립니다. 재미로 보는 유형 비교이며 같은 성과를 뜻하지 않습니다. <Link href="/ceo">닮은 사업가 찾기</Link></p></details>
            <details><summary>태어난 시간을 몰라도 되나요?</summary><p>생년월일만 입력해도 기본 풀이를 볼 수 있습니다. 시간을 아시면 시주까지 포함해서 풀이합니다. 리포트를 볼 때 시간을 모르면 입력 화면에서 ‘모름’을 선택하세요. 시간에 따라 달라지는 해석에는 제한이 있습니다.</p></details>
            <details><summary>사정률이나 낙찰을 예측하나요?</summary><p>사정률이나 낙찰 확률을 예측하지 않습니다. 생년월일과 날짜를 명리 기준으로 해석하는 참고 정보이며, 투찰금액 산정 근거가 아닙니다. 실제 입찰은 공고와 마감 시간을 우선해 판단하세요. <Link href="/method">계산 방법 보기</Link></p></details>
            <div className="h6-help"><Link href="/pricing#steps">처음 이용하는 방법 →</Link><Link href="/faq">자주 묻는 질문 더 보기 →</Link><Link href="/contact">문의하기 →</Link></div>
          </section>
        </details>
        <details><summary>입찰 가이드와 사주 용어</summary>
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
        </details>
      </div>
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
