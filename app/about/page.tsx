import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { BRAND } from '@/lib/brand';
import { BIZ, bizFooterLine } from '@/lib/bizinfo';
import { CARD_START } from '@/lib/nav';
import '../home6.css';

const title = '낙찰사주 소개·운영 정보·공식 채널';
export const metadata: Metadata = {
  title,
  description: BRAND.description,
  alternates: { canonical: '/about' },
  openGraph: { title, description: BRAND.description, url: `${BRAND.url}/about`, type: 'website', siteName: BRAND.name, locale: 'ko_KR', images: ['/api/og'] },
  twitter: { card: 'summary_large_image', title, description: BRAND.description, images: ['/api/og'] },
};

const ld = {
  '@context': 'https://schema.org', '@type': 'AboutPage',
  '@id': `${BRAND.url}/about#page`, url: `${BRAND.url}/about`,
  name: title, description: BRAND.description, inLanguage: 'ko',
  isPartOf: { '@id': `${BRAND.url}/#site` },
  about: { '@id': `${BRAND.url}/#service` },
  mainEntity: { '@id': `${BRAND.url}/#org` },
};

export default function About() {
  return <div className="app home6">
    <SiteTop />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <main id="main-content" tabIndex={-1}>
      <header className="h6-sec">
        <p className="h6-eye">공식 서비스 소개</p>
        <h1 className="h6-h">낙찰사주는 어떤 서비스인가요?</h1>
        <p className="h6-lead">{BRAND.description}</p>
        <Link className="h6-cta" href={CARD_START.href}>{CARD_START.label} →</Link>
      </header>
      <section className="h6-sec" aria-labelledby="about-services">
        <h2 id="about-services" className="h6-h">여기서 확인할 수 있는 내용</h2>
        <div className="h6-purposes">
          <section className="h6-purpose"><h3>나의 대표 유형과 강점</h3><p>생년월일로 대표 유형과 닮은 CEO를 살펴봅니다. 더 자세한 강점·주의점은 대표 사주에서 확인할 수 있습니다.</p><ul><li><Link href="/ceo">나와 닮은 CEO →</Link></li><li><Link href="/product/daepyo">대표 사주 내용·예시 →</Link></li></ul></section>
          <section className="h6-purpose"><h3>회사와 사람의 관계</h3><p>법인 설립일로 회사의 명식을 보고, 대표와 회사·발주처·동업자의 관계를 명리 기준으로 해석합니다.</p><ul><li><Link href="/hoesa">회사 사주 →</Link></li><li><Link href="/balju">발주처 궁합 →</Link></li></ul></section>
          <section className="h6-purpose"><h3>일정과 사업운의 흐름</h3><p>개업·계약·투찰 등 일정의 후보 날짜와 월별 흐름을 살펴봅니다. 실제 공고·마감·계약 조건을 우선하여 참고하세요.</p><ul><li><Link href="/taekil">개업·계약 택일 →</Link></li><li><Link href="/product/calendar">사업 택일 달력 →</Link></li></ul></section>
        </div>
      </section>
      <section className="h6-sec" aria-labelledby="about-use">
        <h2 id="about-use" className="h6-h">무료로 시작하고, 필요한 풀이만 선택합니다</h2>
        <p>기본 풀이는 회원가입 없이 무료로 확인할 수 있습니다. 서비스별 무료 범위가 다르며, 상세 리포트는 내용·예시·가격을 확인한 뒤 구매를 선택합니다.</p>
        <div className="h6-help"><Link href="/pricing">이용 순서·요금 →</Link><Link href="/samples">리포트 예시 →</Link><Link href="/find">결제한 사주 다시 찾기 →</Link></div>
      </section>
      <section className="h6-sec" aria-labelledby="about-method">
        <h2 id="about-method" className="h6-h">계산과 해석의 기준</h2>
        <p>생년월일과 입력한 출생시간, 법인·기관의 설립일 등을 만세력과 사주명리 기준으로 해석합니다. 명식 계산 방법과 출생시간을 모를 때의 한계는 계산 방법 페이지에 공개합니다.</p>
        <p>낙찰사주는 사정률·낙찰 확률을 예측하거나 사업 성과를 보장하지 않습니다. 풀이와 점수는 참고·오락용이며, 실제 투찰금액 산정이나 투자 판단의 근거가 아닙니다.</p>
        <div className="h6-help"><Link href="/method">계산 방법 →</Link><Link href="/faq">자주 묻는 질문 →</Link></div>
      </section>
      <section className="h6-sec" aria-labelledby="about-channels">
        <h2 id="about-channels" className="h6-h">공식 홈페이지와 네이버 블로그</h2>
        <div className="h6-help"><Link href="/">낙찰사주 공식 홈페이지 · nakchalsaju.com</Link></div><p>무료 결과 확인, 상세 리포트 구매와 다시 보기, 고객센터를 제공합니다.</p>
        <div className="h6-help"><a href={BRAND.blog} rel="me">낙찰사주 공식 네이버 블로그 →</a></div><p>서비스 이용 안내와 입찰·사주 칼럼을 발행합니다.</p>
      </section>
      <section className="h6-sec" aria-labelledby="about-operator">
        <h2 id="about-operator" className="h6-h">운영 정보와 고객센터</h2>
        <p>낙찰사주는 {BIZ.company}가 운영합니다.</p>
        <p className="h6-biz">{bizFooterLine()}</p>
        <div className="h6-help"><Link href="/contact">문의하기 →</Link><Link href="/refund">환불 안내 →</Link></div>
      </section>
    </main>
    <footer className="h6-foot"><p className="h6-flinks"><Link href="/">낙찰사주 홈</Link><Link href="/terms">이용약관</Link><Link href="/privacy">개인정보처리방침</Link></p></footer>
  </div>;
}
