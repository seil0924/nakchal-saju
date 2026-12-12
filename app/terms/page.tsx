import Link from 'next/link';
import { bizFooterLine } from '@/lib/bizinfo';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';

export const metadata = {
  title: '이용약관',
  description: '낙찰사주 서비스 이용 조건, 디지털 콘텐츠 구매·열람과 이용자의 권리 및 책임을 안내합니다.',
  alternates: { canonical: '/terms' },
  openGraph: {
    url: 'https://nakchalsaju.com/terms', type: 'website', locale: 'ko_KR', siteName: '낙찰사주',
    images: ogCard({ seal: '約', k: '利用約款', t: '이용약관', s: '낙찰사주 · 나인굿즈' }),
  },
};

const SECTIONS: [string, string][] = [
  ['제1조 (목적)', '본 약관은 「나인굿즈」(이하 “회사”)가 제공하는 ‘낙찰사주’ 및 관련 제반 서비스(이하 “서비스”)의 이용과 관련하여 회사와 회원의 권리·의무 및 책임사항, 이용조건 및 절차를 규정함을 목적으로 합니다.'],
  ['제2조 (정의)', '① “서비스”란 회사가 사주명리(만세력)를 기반으로 대표·법인의 사주 해설, 오늘의 투찰 택일, 발주처·동업·협정 궁합 등 참고·오락 목적의 정보를 제공하는 것을 말합니다. ② “회원”이란 본 약관에 동의하고 소셜 계정(카카오) 등으로 가입하여 서비스를 이용하는 자를 말합니다. ③ “유료서비스”란 개별 상품(대표 사주·투찰 택일·발주처 궁합·회사 대운·사업운 캘린더 등)의 열람 등 회사가 유료로 제공하는 서비스를 말합니다.'],
  ['제3조 (약관의 게시와 개정)', '회사는 본 약관을 서비스 화면에 게시하며, 관련 법령을 위배하지 않는 범위에서 약관을 개정할 수 있습니다. 개정 시 적용일자 및 사유를 명시하여 최소 7일(회원에게 불리하거나 중대한 변경은 30일) 전부터 공지합니다.'],
  ['제4조 (서비스의 내용 및 성격)', '① 회사가 제공하는 모든 결과물(사정률·궁합 점수·택일·해설 등)은 사주명리 이론에 기반한 참고·오락 정보이며, 미래를 예측하거나 특정 결과를 보장하지 않습니다. ② 결과물은 입찰 투찰금액의 산정 근거, 투자·경영·법률적 판단의 근거로 사용될 수 없으며, 회원이 이를 근거로 한 의사결정 및 그 결과에 대한 책임은 회원 본인에게 있습니다. ③ 공공조달 등의 실제 사정률·낙찰 결과는 회사의 서비스와 무관하게 결정됩니다.'],
  ['제5조 (회원가입 및 계정)', '① 회원가입은 이용자가 약관 및 개인정보 처리방침에 동의하고 소셜 계정 인증을 완료함으로써 성립합니다. ② 만 14세 미만은 가입할 수 없습니다. ③ 회원은 계정 정보를 제3자에게 이용하게 해서는 안 되며, 관리 소홀로 인한 책임은 회원에게 있습니다.'],
  ['제6조 (유료서비스 및 결제)', '① 회사는 개별 상품 단위의 단건 결제 형태로 유료서비스를 제공합니다(정기구독 없음). ② 결제는 회사가 지정한 결제대행사(NHN KCP)를 통해 이루어지며, 회사는 회원의 카드정보 등 결제수단 정보를 직접 저장하지 않습니다. ③ 각 상품의 가격과 포함 범위는 결제 전 화면에 고지합니다.'],
  ['제7조 (청약철회 및 환불)', '① 유료서비스는 디지털콘텐츠의 특성상, 콘텐츠 열람(리포트 확인)이 개시된 경우 청약철회가 제한될 수 있습니다(전자상거래법 제17조 등). 회사는 결제 전 이를 고지합니다. ② 열람하지 않은 유료서비스 또는 회사의 귀책으로 이용이 불가한 경우 등은 관련 법령에 따라 환불합니다.'],
  ['제8조 (회원의 의무)', '회원은 타인의 정보 도용, 서비스의 부정 이용, 자동화된 수단을 통한 접근·수집, 회사의 지식재산권 침해 등을 하여서는 안 됩니다.'],
  ['제9조 (면책조항)', '① 회사는 제4조에 따른 서비스의 성격상 결과물의 정확성·적합성·특정 목적 부합성을 보증하지 않습니다. ② 회사는 천재지변, 회원의 귀책, 제3자(소셜 로그인·PG 등) 서비스의 장애 등 회사의 통제를 벗어난 사유로 인한 손해에 책임을 지지 않습니다. ③ 회원 간 또는 회원과 제3자 간 서비스를 매개로 발생한 분쟁에 회사는 개입하지 않으며 책임을 지지 않습니다.'],
  ['제10조 (지식재산권)', '서비스 및 결과물에 대한 저작권 등 지식재산권은 회사에 귀속되며, 회원은 회사의 사전 동의 없이 이를 복제·배포·상업적으로 이용할 수 없습니다.'],
  ['제11조 (분쟁해결 및 준거법)', '본 약관은 대한민국 법령에 따라 규율·해석되며, 서비스 이용과 관련한 분쟁의 관할법원은 민사소송법에 따릅니다.'],
];

export default function Terms() {
  return (
    <div className="app">
      <SiteTop />
      <div className="hero"><h1>이용약관</h1>
        <p><Link href="/" style={{ color: 'var(--krds-color-light-gray-60)', textDecoration: 'underline' }}>← 홈으로</Link></p></div>
      <div className="wrap">
        <div className="card" style={{ lineHeight: 1.8, fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-80)' }}>
          <p style={{ color: 'var(--krds-color-light-gray-60)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', marginBottom: 14 }}>시행일자: 2026년 7월 15일</p>
          {SECTIONS.map(([h, b], i) => (
            <p key={i} style={{ marginTop: i ? 14 : 0 }}><b style={{ color: 'var(--navy)' }}>{h}</b><br />{b}</p>
          ))}
          <p style={{ marginTop: 16, paddingTop: 14, borderTop: '1px dashed var(--krds-color-light-gray-10)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>
            {bizFooterLine()}
          </p>
        </div>
      </div>
    </div>
  );
}
