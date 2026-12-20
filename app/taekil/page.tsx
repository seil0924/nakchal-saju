import '@/app/en/date-picker/date-picker.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { TAEKIL, OFFICER_KO } from '@/lib/taekil';
import TaekilPick from '@/app/_components/TaekilPick';
import { ogCard, ogCardUrl } from '@/lib/og';
import { kstYmd } from '@/lib/kst';
import SiteTop from '@/app/_components/SiteTop';
import { TAEKIL_YEARS } from '@/lib/taekil-year';
import Mascot from '@/app/_components/Mascot';

// "앞으로 90일" 목록이라 배포 때 한 번 구우면 며칠 뒤엔 지난 날짜를 보여준다. 그래서 주기적으로 다시 굽는다.
// 내용은 KST 자정에 한 번 바뀐다. 한 시간 주기면 자정부터 1시까지 어제 날짜가 남아 있어서 5분으로 줄였다(2026-10-28).
// 다시 굽는 일은 방문이 있을 때만 일어나고 계산뿐이라 비용이 거의 없다.
export const revalidate = 300;

const CARD = { seal: '擇', k: '擇日 · 언제 시작할 것인가', t: '개업·설립·계약·이전·입찰\n좋은 날 고르기', s: '건제십이신으로 앞으로 90일 · 무료' };

const BASE = 'https://nakchalsaju.com';

export const metadata: Metadata = {
  title: { absolute: '택일: 개업일·법인 설립일·계약일·이사날 좋은 날 | 낙찰사주' },
  description: '개업일, 법인 설립일, 계약일, 사무실 이전, 입찰일. 건제십이신으로 앞으로 90일 중 결이 맞는 날을 가려 놓았습니다. 절기는 표가 아니라 태양 황경으로 직접 계산합니다.',
  keywords: ['택일', '개업일 택일', '법인 설립일', '계약일 택일', '이사 좋은 날', '사무실 이전 택일', '건제십이신', '좋은 날'],
  alternates: { canonical: '/taekil', languages: { 'ko-KR': '/taekil', 'en': '/en/date-picker' } },
  openGraph: {
    title: '택일: 언제 시작할 것인가',
    description: '개업·설립·계약·이전·입찰. 앞으로 90일 중 결이 맞는 날.',
    url: BASE + '/taekil', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD),
  },
  twitter: { card: 'summary_large_image', title: '택일: 언제 시작할 것인가', description: '개업·설립·계약·이전·입찰. 앞으로 90일 중 결이 맞는 날.', images: [ogCardUrl(CARD)] },
};

export default function TaekilHub() {
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: '택일: 개업일·법인 설립일·계약일·이사날', url: BASE + '/taekil', inLanguage: 'ko',
    description: '건제십이신으로 앞으로 90일 중 그 일에 맞는 날을 가립니다.',
    hasPart: TAEKIL.map(t => ({ '@type': 'WebPage', name: t.kw, url: `${BASE}/taekil/${encodeURIComponent(t.slug)}` })),
  };
  return (
    <div className="app home taekil-app">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />

      <SiteTop />
      <main id="main-content" tabIndex={-1}>
      <Mascot art="timing" className="pageart" eager />

      <div style={{ padding: '18px 18px 4px' }}>
        <div className="moon-cover">
          <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', color: 'var(--krds-color-light-primary-60)', fontWeight: 'var(--krds-font-weight-bold)', marginBottom: 6 }}>택일</div>
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-heading-medium)', lineHeight: 1.4, color: 'var(--ink)', margin: '2px 0 8px' }}>언제 시작할 것인가</h1>
          <p style={{ fontSize: 'var(--krds-pc-font-size-body-small)', lineHeight: 1.8, color: 'var(--krds-color-light-gray-80)', fontWeight: 'var(--krds-font-weight-regular)', margin: '0 0 16px' }}>
            개업·법인 설립·계약·사무실 이전·입찰. 하는 일에 따라 좋은 날이 다릅니다. 건제십이신(建除十二神)으로
            앞으로 90일 중 결이 맞는 날을 가려 놓았습니다. 회원가입도 결제도 없습니다.
          </p>
        </div>
        <a className="dp-quick-start" href="#date-picker">달력에서 날짜 고르기</a>
      </div>

      <section style={{ padding: '0 18px' }}>
        <div style={{ display: 'grid', gap: 8 }}>
          {TAEKIL.map(t => (
            <Link key={t.slug} href={`/taekil/${encodeURIComponent(t.slug)}`} style={card}>
              <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 4 }}>{t.kw}</div>
              <div style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', lineHeight: 1.7, color: 'var(--krds-color-light-gray-80)' }}>{t.lead}</div>
              <div style={{ marginTop: 7, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {t.good.map(o => (
                  <span key={o} style={pill}>{OFFICER_KO[o].hanja} {OFFICER_KO[o].name}</span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {TAEKIL_YEARS.map(y => (
        <section key={y} style={{ padding: '18px 18px 0' }}>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 8 }}>{y}년 열두 달 표</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {TAEKIL.map(t => (
              <Link key={t.slug} href={`/taekil/${encodeURIComponent(t.slug)}/${y}`} style={{ ...pill, fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--krds-color-light-primary-60)', padding: '7px 12px', textDecoration: 'none' }}>{t.kw.replace(' 택일', '')}</Link>
            ))}
          </div>
        </section>
      ))}

      <div style={{ padding: '18px 18px 0' }}>
        <div style={{ fontFamily: 'var(--serif)', fontWeight: 'var(--krds-font-weight-bold)', fontSize: 'var(--krds-pc-font-size-body-small)', color: 'var(--navy)', marginBottom: 8 }}>바로 골라 보기</div>
      </div>
      <TaekilPick slug="개업일" showTabs todayYmd={kstYmd()} />

      <section className="bz-read" style={{ padding: '0 18px 24px' }}>
        <h3>건제십이신이 무엇인가</h3>
        <p>하루에 한 칸씩 도는 열두 개의 이름표입니다. 건·제·만·평·정·집·파·위·성·수·개·폐. 그날의 일지(日支)를
          그달의 월지(月支)에 견주어 어느 이름이 붙는지가 정해집니다. 동아시아 책력이 몇백 년째 날을 고를 때
          써 온 방식이고, 셈 자체는 단순합니다.</p>

        <h3>왜 절기를 직접 계산하는가</h3>
        <p>이름이 정해지려면 그 날이 어느 절기 구간에 들어 있는지를 알아야 합니다. 절기는 매년 같은 날짜에 들지
          않습니다. 태양이 특정 황경에 닿는 순간이라 해마다 몇 시간씩 밀립니다. 표에서 읽어 오면 경계에 걸린
          날이 한 달 통째로 밀립니다. 그래서 직접 계산합니다.</p>

        <h3>손 없는 날과는 다릅니다</h3>
        <p>손 없는 날은 음력 끝자리가 아홉과 영인 날을 말하는 <b>별개의 계산</b>입니다. 여기 나오는 날은 절기로 나눈
          달과 그날의 일지로 정합니다. 두 결과는 겹칠 수도 갈릴 수도 있습니다. 어느 쪽이 옳다고 다투는 대신,
          무엇을 근거로 골랐는지 밝혀 두는 편이 낫다고 봅니다.</p>

        <h3>더 볼 것</h3>
        <p>사무실을 옮기실 것이라면 날짜와 함께 <Link href="/jari">방위와 거리</Link>를 같이 보는 편이 낫습니다.
          용어가 낯설면 <Link href="/glossary">용어사전</Link>에 정리해 두었습니다.
          영어로 필요하시면 <Link href="/en/date-picker" hrefLang="en">Auspicious Date Picker</Link>가 같은 엔진으로 돕니다.</p>
      </section>
      </main>
    </div>
  );
}

const card: React.CSSProperties = {
  display: 'block', background: '#fff', border: '1px solid var(--line)',
  borderRadius: 12, padding: '13px 15px', textDecoration: 'none',
};
const pill: React.CSSProperties = {
  fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-gray-60)',
  background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-secondary-20)', borderRadius: 'var(--krds-radius-max)', padding: '3px 8px',
};

