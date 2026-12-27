import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';
import FortunePicker from '@/app/fortune/FortunePicker';
import styles from '../business-year.module.css';
import { ILGAN } from '@/lib/ilgan';
import { SAEUN_YEARS } from '@/lib/saeun-ilgan';

const BASE = 'https://nakchalsaju.com';
const MIN = 2026, MAX = 2035;

const STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
const STEM_COLOR = ['푸른', '푸른', '붉은', '붉은', '노란', '노란', '흰', '흰', '검은', '검은'];
const BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
const BR_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
const LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const SANHE = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];
const CHONG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
const GEN: Record<string, string> = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const KE: Record<string, string> = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
const THEME: Record<string, string> = {
  화: '火 기운이 강해 속도·확장·경쟁·가시성이 두드러지는 해',
  목: '木 기운의 해: 성장·시작·새 판을 벌이기에 좋은 흐름',
  토: '土 기운의 해: 안정·기반·신뢰가 힘이 되는 해',
  금: '金 기운의 해: 결실·정리·수확과 규율이 중요한 해',
  수: '水 기운의 해: 유연·지혜·준비와 흐름 읽기가 관건',
};
const BASE_TXT: Record<string, string> = {
  taese: '본인의 해(태세): 주도권과 변화가 함께 오는 해.',
  liuhe: '올해와 육합(六合): 귀인·협력운이 좋은 해.',
  sanhe: '올해와 삼합(三合): 큰 흐름을 함께 타는 해.',
  chong: '올해와 충(沖): 변화·이동수가 큰 해.',
  none: '올해와 큰 충·합은 없는 해: 실속과 관리가 관건.',
};
const NUANCE: Record<string, string> = {
  gen_in: '올해가 밀어주는 기운: 지원·성장운 가세, 적극적으로.',
  gen_out: '기운을 내주는 자리: 소진 주의, 내실 다지기.',
  ke_in: '눌리는 기운: 무리한 확장보다 수비·관리.',
  ke_out: '취하는 기운: 재물·기회에 적극적으로.',
  same: '같은 기운: 경쟁 속 차별화가 관건.',
};
const mod = (n: number, m: number) => ((n % m) + m) % m;
function yInfo(y: number) {
  const s = mod(y - 4, 10), b = mod(y - 4, 12);
  return { s, b, el: STEM_EL[s], ganzhi: STEM_KO[s] + BRANCH_KO[b] + '년', label: STEM_COLOR[s] + ' ' + ANIMAL[b] + '의 해', theme: THEME[STEM_EL[s]] };
}
function branchRel(b: number, Y: number) {
  if (b === Y) return 'taese';
  if (LIUHE.some(p => p.includes(b) && p.includes(Y))) return 'liuhe';
  if (SANHE.some(g => g.includes(b) && g.includes(Y))) return 'sanhe';
  if (CHONG.some(p => p.includes(b) && p.includes(Y))) return 'chong';
  return 'none';
}
function stemRel(pE: string, yE: string) {
  if (GEN[yE] === pE) return 'gen_in';
  if (GEN[pE] === yE) return 'gen_out';
  if (KE[yE] === pE) return 'ke_in';
  if (KE[pE] === yE) return 'ke_out';
  return 'same';
}
function build(y: number) {
  const { b: Yb, el: yE } = yInfo(y);
  return [...Array(12)].map((_, b) => {
    const base = BASE_TXT[branchRel(b, Yb)];
    const rows = [0, 12, 24, 36, 48].map(o => {
      const by = 1960 + b + o, ps = mod(by - 4, 10), pE = STEM_EL[ps];
      return { by, ganzhi: STEM_KO[ps] + BRANCH_KO[b], nuance: NUANCE[stemRel(pE, yE)] };
    });
    return { a: ANIMAL[b] + '띠', h: BR_HAN[b], base, rows };
  });
}

export function generateStaticParams() {
  return Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ year: String(MIN + i) }));
}
export function generateMetadata({ params }: { params: { year: string } }): Metadata {
  const y = Number(params.year);
  if (!Number.isInteger(y) || y < MIN || y > MAX) return {};
  const yi = yInfo(y);
  const title = `${y} ${yi.ganzhi} 12지신 사업·입찰운세: 출생연도별`;
  const description = `${y}년(${yi.ganzhi}, ${yi.label}) 띠별·출생연도별 사업·입찰운세. 같은 띠라도 년주(年柱)에 따라 다른 올해의 수주 흐름과 실전 수칙.`;
  return {
    title, description,
    keywords: [`${y} 사업운세`, '띠별 운세', '출생연도별 운세', '12지신 운세', yi.ganzhi, '입찰운'],
    alternates: { canonical: `/saeobunse/${y}` },
    openGraph: { title: `${y} ${yi.ganzhi} 12지신 사업·입찰운세`, description: '띠별·출생연도별 올해의 수주 흐름', type: 'article', siteName: '낙찰사주', url: `${BASE}/saeobunse/${y}`,
      images: ogCard({ seal: '運', k: `${yi.ganzhi} · 十二支`, t: `${y} 12지신 사업·입찰운세`, s: '출생연도별 올해의 수주 흐름' }) },
  };
}

export default function YearPage({ params }: { params: { year: string } }) {
  const y = Number(params.year);
  if (!Number.isInteger(y) || y < MIN || y > MAX) notFound();
  const yi = yInfo(y);
  const DATA = build(y);
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: `${y} ${yi.ganzhi} 12지신 사업·입찰운세`,
    description: `${y}년 띠별·출생연도별 사업·입찰 운세와 실전 수칙.`,
    author: { '@type': 'Organization', name: '낙찰사주' }, publisher: { '@id': BASE + '/#org' },
    inLanguage: 'ko', datePublished: `${y}-01-01`, mainEntityOfPage: `${BASE}/saeobunse/${y}`,
  };
  const years = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
  return (
    <div className="app home">
      <SiteTop />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld) }} />

      <div className={styles.wrap}>
        <header className={styles.header}>
          <p className={styles.eye}>{yi.ganzhi} · {yi.label}</p>
          <h1>{y}년 띠별 사업·입찰운세</h1>
          <p className={styles.intro}>{yi.theme}입니다.</p>
        </header>

        <h2>내 띠와 태어난 해로 보기</h2>
        <FortunePicker label="열두 띠" columns={4} choices={DATA.map((t,i)=>({id:'animal-'+i,label:t.a}))}>
          {DATA.map(t=><article key={t.a} className={styles.result}>
            <h3>{t.a} · {t.h}</h3>
            <p>{t.base}</p>
            <dl>
              {t.rows.map(r=><div key={r.by}>
                <dt>{r.by}년<small>{r.ganzhi}년생</small></dt><dd>{r.nuance}</dd>
              </div>)}
            </dl>
          </article>)}
        </FortunePicker>

        {SAEUN_YEARS.includes(y) && <section>
          <h2>일간별 {y}년 사업운</h2>
          <p>태어난 날의 천간인 일간을 고르면 매달 주의할 점을 볼 수 있어요.</p>
          <nav aria-label="일간별 사업운">
            {ILGAN.map(x=><Link key={x.slug} href={`/saeobunse/${y}/${encodeURIComponent(x.slug)}`}>{x.slug}</Link>)}
          </nav>
        </section>}
        <details>
          <summary>다른 해의 띠별 운세 보기</summary>
          <nav aria-label="연도 선택">
            {years.map(yy=><Link key={yy} href={`/saeobunse/${yy}`} aria-current={yy===y?'page':undefined}>{yy}</Link>)}
          </nav>
        </details>
        {y===2027 && <Link className={styles.action} href="/fortune/2027">2027 신년운세 · 1·2월 무료 보기 →</Link>}
        <p><Link href="/reading?cat=sajeong">내 생년월일로 오늘부터 7일 무료로 보기 →</Link></p>
        <p className={styles.notice}>띠는 입춘에 바뀝니다. 연초에 태어났다면 <Link href="/manse">무료 만세력</Link>에서 내 띠를 확인하세요. 전통 명리 해석은 참고용이며 낙찰을 예측하지 않습니다.</p>
      </div>
    </div>
  );
}
