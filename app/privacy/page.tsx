import Link from 'next/link';
import { ogCard } from '@/lib/og';
import VisitPreference from './VisitPreference';
import SiteTop from '@/app/_components/SiteTop';
import { BIZ } from '@/lib/bizinfo';

export const metadata = {
  title: '개인정보처리방침',
  description: '낙찰사주에서 처리하는 개인정보의 항목·목적·보유 기간과 이용자의 권리 행사 방법을 안내합니다.',
  alternates: { canonical: '/privacy' },
  openGraph: {
    url: 'https://nakchalsaju.com/privacy', type: 'website', locale: 'ko_KR', siteName: '낙찰사주',
    images: ogCard({ seal: '私', k: '個人情報 處理方針', t: '개인정보 처리방침', s: '낙찰사주 · 나인굿즈' }),
  },
};

const SECTIONS: [string, string][] = [
  ['1. 수집하는 개인정보 항목', '• 회원가입·인증(소셜 로그인): 소셜 계정 식별자, 이메일, 프로필 이름(카카오로부터 제공). • 서비스 이용(사주 산출): 대표자 성명, 생년월일, 선택 입력한 태어난 시각·출생 도시·성별, 회사(법인) 상호·설립일, 발주처/동업/협정 대상 정보(이용자 입력 범위). • 유료서비스 결제 시(회원가입 없이): 구매자 성함, 휴대폰 번호. 결제 일시·금액·상품·결제수단명·주문번호·결제대행사 거래번호(카드번호 등 결제 인증정보는 결제대행사가 처리하며 회사는 보관하지 않음). • 자동 수집: 접속 로그, 기기·브라우저 정보, 쿠키.'],
  ['2. 개인정보의 수집·이용 목적', '회원 식별 및 가입·로그인, 결제한 이용자 확인과 다른 기기에서 구매 내역 다시 찾기(성함·휴대폰 번호), 사주명리 기반 참고 정보(사정률·궁합·택일·해설) 산출 및 제공, 유료서비스 결제·정산·환불, 보관함 등 이용 내역 관리, 알림(아침 전망·길일) 발송(동의 시), 고객 문의 응대, 부정이용 방지 및 서비스 개선.'],
  ['3. 개인정보의 보유·이용 기간', '회원 정보는 회원 탈퇴 시까지 보유하며, 관련 법령에 따라 보존이 필요한 경우 해당 기간 보관합니다. (전자상거래법: 계약·청약철회 기록 5년, 대금결제·재화공급 기록 5년, 소비자 불만·분쟁처리 기록 3년, 표시·광고 기록 6개월) 결제 때 받은 구매자 성함·휴대폰 번호는 거래기록과 함께 5년 보관한 뒤 지웁니다. 구매 내역 찾기의 남용을 막기 위한 접속 기록은 접속 주소를 알아볼 수 없게 바꿔 1시간만 둡니다.'],
  ['4. 개인정보의 제3자 제공', '회사는 이용자의 개인정보를 원칙적으로 제3자에게 제공하지 않으며, 이용자가 사전에 동의한 경우 또는 법령에 근거가 있는 경우에 한합니다.'],
  ['5. 개인정보 처리의 위탁', '서비스 제공을 위해 다음 업무를 위탁할 수 있습니다. • 인증·데이터베이스: Supabase • 호스팅·배포: Vercel • 결제대행(PG): NHN KCP • 소셜 로그인: 카카오(카카오 로그인). 위탁 시 관련 법령에 따라 개인정보가 안전하게 관리되도록 규정합니다.'],
  ['6. 이용자 및 법정대리인의 권리', '이용자는 언제든지 자신의 개인정보를 조회·수정·삭제·처리정지 요청 및 동의 철회(회원 탈퇴)를 할 수 있으며, 회사는 지체 없이 조치합니다.'],
  ['7. 개인정보의 파기', '보유기간 경과 또는 처리목적 달성 시 지체 없이 파기합니다. 전자적 파일은 복구 불가능한 방법으로 삭제하고, 출력물은 분쇄·소각합니다.'],
  ['8. 개인정보의 안전성 확보 조치', '접근 권한 관리, 접근통제, 전송구간 암호화(HTTPS), 접속기록 보관 등 관리적·기술적 보호조치를 시행합니다.'],
  ['9. 쿠키의 운용', '서비스는 로그인 세션 유지와, 결제한 이용자가 같은 기기에서 구매한 리포트를 다시 열 수 있도록 구매자 식별값(성함·번호를 알아볼 수 없게 바꾼 값)을 쿠키로 둡니다(1년). 이용자는 브라우저 설정으로 이를 거부할 수 있으며, 이용자는 브라우저 설정으로 이를 거부할 수 있습니다(일부 기능 제한 가능).'],
  ['10. 개인정보 보호책임자', `개인정보 보호책임자: 오세일(대표), 연락처: ${BIZ.email} / ${BIZ.tel}. 이용자는 개인정보 관련 문의·불만·피해구제를 위 연락처로 요청할 수 있으며, 개인정보침해신고센터(privacy.kisa.or.kr, 국번없이 118) 등에도 상담·신고할 수 있습니다.`],
  ['11. 방침의 변경', '본 방침은 법령·서비스 변경에 따라 개정될 수 있으며, 변경 시 시행 최소 7일 전 공지합니다.'],
];

export default function Privacy() {
  return (
    <div className="app">
      <SiteTop />
      <div className="hero"><h1>개인정보처리방침</h1>
        <p><Link href="/" style={{ color: 'var(--krds-color-light-gray-60)', textDecoration: 'underline' }}>← 홈으로</Link></p></div>
      <div className="wrap">
        <div className="card" style={{ lineHeight: 1.8, fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-80)' }}>
          <p style={{ color: 'var(--krds-color-light-gray-60)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', marginBottom: 14 }}>시행일자: 2026년 10월 23일(개정: 결제 시 구매자 성함·휴대폰 번호 수집 추가) · 최초 시행 2026년 7월 15일 · 나인굿즈는 「개인정보 보호법」 등 관련 법령을 준수합니다.</p>
          <VisitPreference />
          {SECTIONS.map(([h, b], i) => (
            <p key={i} style={{ marginTop: i ? 14 : 0 }}><b style={{ color: 'var(--navy)' }}>{h}</b><br />{b}</p>
          ))}
          <p style={{ marginTop: 16, paddingTop: 14, borderTop: '1px dashed var(--krds-color-light-gray-10)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)' }}>
            나인굿즈 · 대표 오세일 · 개인정보 보호책임자 오세일 · 문의 {BIZ.email} · {BIZ.tel}
          </p>
        </div>
      </div>
    </div>
  );
}
