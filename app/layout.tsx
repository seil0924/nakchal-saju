import './globals.css';
import './krds-normalize.css';
import './ui.css';
import type { Metadata } from 'next';
import DesktopSidebar from '@/app/_components/DesktopSidebar';
import TapFX from '@/app/_components/TapFX';
import ScrollTop from '@/app/_components/ScrollTop';
import PayNotice from '@/app/_components/PayNotice';
import AddToHome from '@/app/_components/AddToHome';
import BottomTab from '@/app/_components/BottomTab';

export const metadata: Metadata = {
  metadataBase: new URL('https://nakchalsaju.com'),
  title: { default: '낙찰사주: 입찰하는 대표를 위한 사주, 생년월일로 뽑는 대표 카드', template: '%s · 낙찰사주' },
  description: '생년월일을 넣으면 대표 카드가 나옵니다. 오늘이 넣기 편한 날인지, 앞으로 7일 가운데 가장 편한 평일, 지금 달의 흐름과 2027년 움직일 달, 내 대표 유형과 닮은 거장까지 무료입니다. 대표 사주, 회사 사주, 궁합, 투찰 택일도 만세력으로 봅니다.',
  keywords: ['대표 사주', '사업가 사주', '닮은 CEO', '사장 사주', '사업운', '회사 사주', '법인 사주', '낙찰사주', '사정률', '입찰', '경매', '공매', '법원경매', '조달', '수주', '만세력', '발주처 궁합', '법인 운세', '입찰 택일'],
  openGraph: {
    title: '낙찰 소식이 뜸할 때, 내 운은 어디쯤일까',
    description: '오늘이 넣기 편한 날인지, 지금 달의 흐름과 다음 움직일 달, 내 대표 유형을 카드 한 장으로. 회원가입 없이 무료입니다.',
    type: 'website', locale: 'ko_KR', siteName: '낙찰사주',
    images: [{ url: '/api/og', width: 1200, height: 630, alt: '낙찰사주 · 會社 사주 전문' }],
  },
  twitter: { card: 'summary_large_image', title: '입찰하는 대표를 위한 사주 · 낙찰사주', description: '생년월일로 뽑는 대표 카드. 오늘과 지금 달의 흐름, 내 대표 유형', images: ['/api/og'] },
  robots: { index: true, follow: true },
  // RSS 위치를 모든 화면 머리에 알린다(네이버 서치어드바이저·구독기가 찾는다). canonical 과 달리 물려받아도 문제없다.
  alternates: { types: { 'application/rss+xml': [{ url: '/rss.xml', title: '낙찰사주 칼럼' }] } },
  // canonical 은 여기 두면 안 된다. 개별 canonical 이 없는 페이지가 전부 이걸 물려받아
  // 자기 자신이 아니라 홈을 정본으로 가리키게 된다 — 구글에 "나는 홈의 사본"이라고 말하는 꼴이다.
  // 홈의 canonical 은 app/page.tsx 가 직접 선언한다. 나머지는 자기 주소로 자동 정본이 된다.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '0qBkF3KE6jGqkm5dOBP2lhKzyHDqTGRwqm2ZNgQVn5Y',
    other: { 'naver-site-verification': process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || '276fc75478f167334e1f19c9ddcb64d44d05a6ac' },
  },
};

// 구조화 데이터(JSON-LD) — 검색·AI가 서비스 정체를 정확히 이해하도록
const LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': 'https://nakchalsaju.com/#org',
      name: '낙찰사주', alternateName: 'nakchal-saju', url: 'https://nakchalsaju.com',
      logo: 'https://nakchalsaju.com/og.png',
      slogan: '재주는 갖추셨습니다. 그 운칠(運七)을 짚어드립니다.',
      description: '공공입찰에 참여하는 기업 대표와 입찰 담당자를 위한 사주명리(만세력) 기반 참고 서비스. 생년월일로 오늘과 이번 달의 흐름, 대표 유형, 닮은 거장 CEO를 보여 주는 대표 카드, 투찰 택일, 대표 사주, 발주처·동업·협정 궁합, 회사 대운, 개업 택일을 제공한다. 사정률은 복수예비가격 추첨으로 정해지므로 예측하지 않는다.',
      knowsAbout: ['대표 사주', '사업가 사주', '닮은 CEO', '사주명리', '만세력', '공공입찰', '조달', '나라장터', '낙찰', '투찰 택일', '발주처 궁합', '법인 설립일 사주', '회사 대운', '십성', '오행', '일간', '관재수', '동업 궁합'],
      areaServed: { '@type': 'Country', name: '대한민국' },
    },
    {
      '@type': 'WebSite', '@id': 'https://nakchalsaju.com/#site',
      url: 'https://nakchalsaju.com', name: '낙찰사주', inLanguage: 'ko',
      description: '입찰하는 대표를 위한 사주. 오늘의 투찰 택일, 사업운, 대표 유형, 닮은 거장 CEO, 회사 사주와 궁합',
      publisher: { '@id': 'https://nakchalsaju.com/#org' },
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: 'https://nakchalsaju.com/balju?q={search_term_string}' }, 'query-input': 'required name=search_term_string' },
    },
    {
      '@type': 'Service', '@id': 'https://nakchalsaju.com/#service',
      name: '낙찰사주: 회사 사주·투찰 택일·발주처 궁합',
      serviceType: '사주명리 기반 비즈니스 의사결정 참고 서비스',
      provider: { '@id': 'https://nakchalsaju.com/#org' }, areaServed: 'KR',
      audience: { '@type': 'BusinessAudience', name: '공공입찰·조달·수주 사업 기업 대표' },
      description: '대표와 법인의 사주로 투찰 택일, 발주처·동업·협정 궁합, 회사 대운을 만세력으로 짚어드립니다. 입찰·경매·조달 수주 참고·오락용.',
    },
  ],
};

// 여기서 요청 헤더나 로그인 정보를 읽으면 사이트 전체가 정적 파일이 되지 못한다(2026-09-21).
// 그때는 접속 한 번마다 서버가 페이지를 다시 그려서 Vercel CPU 가 그대로 나간다 — 크롤러 한 번 훑으면 수백 번.
// 로그인 계정별 저장 격리는 브라우저가 쿠키에서 읽는다(lib/scope.ts).
// 문서 언어는 한국어가 기본이고, /en·/zh 페이지가 자기 언어로 바꾼다(app/_components/HtmlLang.tsx).
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // /en·/zh 는 HtmlLang 인라인 스크립트가 lang 을 바꾼다. React 가 그걸 불일치로 경고하지 않게 이 속성만 눈감는다.
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* Google Tag Manager */}
        <script dangerouslySetInnerHTML={{ __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-WZR46LPT');` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        {/* 본문: Pretendard(동적 서브셋) · 제목/한자: Noto Serif KR 명조 */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;500;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        {/* Google Tag Manager (noscript) */}
        <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WZR46LPT" height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} /></noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LD) }} />
        {/* Vercel Web Analytics · 대시보드에서 Analytics 활성화 시 조회수·유입경로 수집 */}
        <script defer src="/_vercel/insights/script.js" />
        <ScrollTop />
        <TapFX />
        <AddToHome />
        <div className="shell">
          <DesktopSidebar />
          <div className="dmain"><PayNotice />{children}</div>
        </div>
        <BottomTab />
      </body>
    </html>
  );
}
