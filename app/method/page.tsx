import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import { ogCard } from '@/lib/og';

const CARD = { seal: '法', k: '算出 方法', t: '어떻게 계산하는가', s: '만세력 · 절기 · 진태양시: 근거를 공개합니다' };
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';

const BASE = 'https://nakchalsaju.com';

export const metadata: Metadata = {
  title: '계산 방법론: 절기 천문계산·진태양시·야자시 보정',
  description: '낙찰사주가 사주 명식을 세우는 방법: 절기를 태양황경으로 판정하고, 진태양시(경도 -30분)·서머타임·야자시를 보정하며 음·양력을 자동 변환합니다. 해석은 명리 기반 참고용입니다.',
  alternates: { canonical: '/method' },
  keywords: ['사주 계산 방법', '절기 천문계산', '진태양시 보정', '야자시', '만세력 정확도', '낙찰사주 방법론'],
  openGraph: { title: '계산 방법론 | 낙찰사주', description: '절기 천문계산·진태양시·야자시 보정으로 명식을 세우는 방법', url: `${BASE}/method`, type: 'article', siteName: '낙찰사주', images: ogCard(CARD) },
};

const SEC = [
  {h:'대표의 일하는 방식은 어떻게 읽나요?',p:'태어난 날의 천간을 기준으로 다른 글자를 비겁·식상·재성·관성·인성으로 나눕니다. 태어난 시간을 넣으면 일간을 뺀 일곱 자리, 모르면 다섯 자리를 셉니다. 가장 많이 나온 계열은 동률까지 표시합니다. 월지와 일지 안에 든 천간 중 중심이 되는 본기는 별도로 읽으며 겉에 보이는 오행 수에 더하지 않습니다.'},
  {h:'닮은 사업가와 비교하는 여섯 항목',p:'양쪽 모두 공개 생일과 비교할 수 있는 연·월·일 세 기둥만 씁니다. 일간 오행·음양, 가장 많고 적은 오행, 주요 십성, 공통 신살에 각 한 점을 줍니다. 동률인 오행과 십성은 조합 전체가 같아야 하며 신살은 하나 이상 일치해야 합니다. 점수가 같으면 공동 순위이며 오행 개수 차이의 합이 작은 순으로 세 명까지 표시합니다. 실제 경영 방식이나 자산을 비교한 수치는 아닙니다.'},
  {h:'사업가 유형과 업무 질문',p:'비겁은 창업가형, 식상은 개발자형, 재성은 투자자형, 관성은 운영자형, 인성은 전략가형에 빗댑니다. 일간 하나로 본 기질과 세 기둥의 십성으로 본 역할은 관점이 다릅니다. 매일의 브리핑은 한국 날짜의 천간을 일간과 비교한 십성을 네 가지 업무 질문으로 옮겼습니다.'},
  {h:'대운과 절기월을 읽을 때',p:'개인 대운에는 성별이 필요하고 생시를 모를 때 시작 시점은 추정입니다. 연도는 입춘부터, 열두 달 사업 수첩은 한국에서 절기가 드는 날짜를 기준으로 나눕니다. 절입 당일의 시간대 차이는 수첩에 반영하지 않습니다. 실제 계약이나 투자 판단은 거래 조건과 현금흐름을 먼저 확인하세요.'},
  { h: '절기(節氣)를 천문으로 판정', p: '명리에서 월(月)의 경계는 달력이 아니라 절기로 정합니다. 낙찰사주는 절기를 태양의 위치(황경)로 계산해 판정하므로, 입춘·경칩 같은 절입 시각 부근에 태어난 경우에도 월주(月柱)를 정확히 세웁니다.' },
  { h: '진태양시(眞太陽時) 보정: 경도 약 −30분', p: '한국 표준시(동경 135도 기준)와 실제 국토의 경도 차이로 인해, 시(時)를 정확히 정하려면 약 30분의 보정이 필요합니다. 태어난 시각을 진태양시로 환산해 시주(時柱)의 지지를 바로잡습니다.' },
  { h: '서머타임·야자시 보정', p: '과거 서머타임 시행 기간에 태어난 경우 그 시차를 되돌리고, 밤 11시~자정의 야자시(夜子時) 구간은 날짜 경계 규칙에 따라 일주(日柱)를 정확히 정합니다.' },
  { h: '음·양력 자동 변환', p: '음력·양력, 윤달까지 자동으로 변환해 간지를 찾습니다. 사용자는 알고 있는 달력으로 입력하면 되고, 내부에서 만세력 기준으로 명식을 완성합니다.' },
];

export default function MethodPage() {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: '낙찰사주 계산 방법론: 절기 천문계산·진태양시·야자시 보정',
      description: '사주 명식을 세우는 계산 방법과 보정 원리', mainEntityOfPage: `${BASE}/method`,
      publisher: { '@type': 'Organization', name: '낙찰사주', url: BASE } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: '계산 방법론', item: `${BASE}/method` },
    ] },
  ];
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteTop />
      <div style={{ padding: '18px 18px 4px' }}>
        <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-primary-60)', fontWeight: 'var(--krds-font-weight-bold)', marginBottom: 6 }}>계산 방법</div>
        <div className="moon-cover">
          <Mascot className="article-tiger" art="think" width={135} decorative eager />
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '2px 0 8px' }}>어떻게 계산하나: 명식을 세우는 방법</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 16px' }}>사주 해석의 정확도는 명식을 얼마나 정확히 세우는가에서 갈립니다. 낙찰사주는 아래 원리로 여덟 글자를 계산합니다. 해석 자체는 명리 이론에 기반한 참고·오락용입니다.</p>
        </div>
        {SEC.map((s, i) => (
          <div key={i} style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '15px 16px', marginBottom: 11 }}>
            <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 6 }}>{s.h}</div>
            <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.78, color: 'var(--krds-color-light-gray-80)', margin: 0, fontWeight: 'var(--krds-font-weight-regular)' }}>{s.p}</p>
          </div>
        ))}
        <Link href="/reading?cat=sajeong" style={cta}>내 명식으로 오늘 흐름 보기 →<span style={{ display: 'block', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', marginTop: 3 }}>오늘부터 7일 무료 · 30일 전체는 선택 구매</span></Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '18px 0 22px' }}>
          <Link href="/glossary/절기" style={chip}>절기</Link><Link href="/glossary/진태양시" style={chip}>진태양시</Link><Link href="/glossary/야자시" style={chip}>야자시</Link><Link href="/glossary/만세력" style={chip}>만세력</Link><Link href="/faq" style={chip}>자주 묻는 질문</Link>
        </div>
        <p style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-gray-60)', lineHeight: 1.65, marginBottom: 20 }}>※ 만세력 계산의 정확도를 높인 것이며, 해석과 예측은 명리 이론에 기반한 참고·오락용 정보입니다.</p>
      </div>
    </div>
  );
}
const cta: React.CSSProperties = { display: 'block', textAlign: 'center', background: 'var(--krds-color-light-primary-60)', color: '#fff', border: '1px solid var(--gold2)', borderRadius: 12, padding: '15px', fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-medium)', textDecoration: 'none', marginTop: 6 };
const chip: React.CSSProperties = { fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--navy)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '7px 12px', textDecoration: 'none' };
