import { ReadingArt } from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { PRODUCT_PAGES, productComparison, productPageBySlug, type ProductPage } from '@/lib/product-pages';
import { PRODUCT_GUIDES, productPrice } from '@/lib/product-guide';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { ogCard } from '@/lib/og';
import Preview from '../product/[slug]/Preview';
import TopicPanels from '../product/TopicPanels';
import '../product/[slug]/product.css';

export const metadata: Metadata = {
  title: '리포트 예시·상품 비교 · 어떤 풀이를 볼 수 있나요?',
  description: '사업운과 금전운, 계약운, 동업운을 예시로 읽어보세요. 상품별 무료 범위와 가격, 구매 후 추가되는 풀이를 비교할 수 있습니다.',
  alternates: { canonical: '/samples' },
  openGraph: { title: '상품별 리포트 예시 | 낙찰사주', description: '무료·유료 내용 예시를 읽고 나에게 맞는 풀이 선택하기', type: 'website', siteName: '낙찰사주', images: ogCard({ seal: '例', k: '상품별 내용 예시', t: '어떤 풀이를 볼 수 있나요?', s: '목적 · 준비 정보 · 무료와 유료 비교' }) },
};

function ComparisonCard({ item }: { item: ProductPage }) {
  const guide = PRODUCT_GUIDES[item.key];
  return <article className="sample-compare-card">
    <div>
      <h3>{CAT_INFO[item.key].name}</h3>
      <p>{guide.purpose}</p>
    </div>
    <div><h4>무료로 보는 내용</h4><p>{guide.freeSummary}</p></div>
    <div><h4>구매 후 보는 내용</h4>
      <p className="sample-cost">{item.key==='balju' ? '한 곳 '+won(CAT_INFO.balju.price)+' 또는 전체 패스 ' : ''}{won(productPrice(item.key))} · 한 번 결제</p>
      <ul className="product-list">{item.paid.map(x => <li key={x}>{x}</li>)}</ul>
    </div>
    <details className="product-faq"><summary>준비할 정보</summary><ul className="product-list">{guide.prepare.map(x => <li key={x}>{x}</li>)}</ul></details>
    <div className="product-actions">
      <Link className="product-primary" href={item.href}>{guide.startLabel} →</Link>
      <Link className="product-secondary" href={`/product/${item.slug}#example`}>풀이 예시 보기</Link>
    </div>
  </article>;
}

export default function SamplesPage({ searchParams }: { searchParams: { product?: string | string[]; compare?: string | string[] } }) {
  const p = productPageBySlug(typeof searchParams.product === 'string' ? searchParams.product : 'daepyo') || productPageBySlug('daepyo')!;
  const guide = PRODUCT_GUIDES[p.key];
  const other = typeof searchParams.compare === 'string' ? productPageBySlug(searchParams.compare) : undefined;
  const choices = PRODUCT_PAGES;
  const comparison = productComparison(p);
  const difference = other && productComparison(p,other)?.difference;
  return <div className="app"><SiteTop /><main className="product-page sample-page" id="main-content" tabIndex={-1}>
    <header className="product-heading" id="sample-top">
      <div className="moon-cover">
        <ReadingArt category="sample" /><h1>리포트 예시</h1>
        <p className="product-lead">생년월일 입력과 결제 없이 읽어 보세요.</p>
      </div>
    </header>
    <TopicPanels key={p.slug+'-'+(other?.slug??'')} label="예시와 비교" initial={other?'compare-report':'sample-report'} panels={[
      {id:'sample-report',label:'풀이 예시',content:<section className="product-section sample-report" aria-labelledby="sample-report-title">
        <h2 id="sample-report-title">{CAT_INFO[p.key].name}</h2>
        <Preview k={p.key} />
        <div className="product-actions"><Link className="product-primary" href={p.href}>{guide.startLabel} →</Link><Link className="product-secondary" href={`/product/${p.slug}`}>상품 소개와 준비할 정보 →</Link></div>
        {comparison && <Link className="product-text-link" href={comparison.href}>{CAT_INFO[comparison.target.key].name} 상품과 비교하기 →</Link>}
        <div><a className="product-text-link" href="#choose">다른 상품 예시 고르기 ↑</a></div>
      </section>},
      {id:'choose',label:'상품 선택',content:<section className="product-section" aria-labelledby="choose-title">
        <h2 id="choose-title">어떤 풀이가 궁금하세요?</h2>
        <nav className="sample-choices" aria-label="예시를 볼 상품 선택">{choices.map(item =>
          <a key={item.key} href={`/samples?product=${item.slug}#sample-report`} aria-current={p.key===item.key?'true':undefined}>
            <span className="sample-choice-name">{CAT_INFO[item.key].name}{p.key===item.key && <small>선택됨</small>}</span>
            <b className="sample-cost">{item.key==='balju'?'한 곳 ':''}{won(CAT_INFO[item.key].price)}</b>
          </a>)}</nav>
      <details className="product-faq">
        <summary>계약할 날짜와 한 해 계획, 어떤 풀이를 볼까요?</summary>
        <p><b>30일 캘린더</b>는 오늘부터 30일 중 견적·서명·수금 날짜를 하나씩 짚습니다. 입찰 공고를 앞두고 제출할 시각까지 궁금하다면 <b>투찰 택일</b>을 보세요.</p>
        <p><b>2027년 신년 사업운</b>은 양력 2027년 1~12월 고정판입니다. 정미년과 내 사주의 관계, 연초부터 연말까지 월별 운세를 읽어요.</p>
        <p><b>연간 캘린더</b>는 이달부터 양력 열두 달의 일정과 석 달씩 나눈 네 구간의 조언을 담습니다. <b>연간 사업운 분석</b>은 절기가 바뀌는 날을 기준으로 열두 달을 나누고 거래 사례 12개와 질문 48개로 사업 계획을 점검합니다.</p>
      </details>
    </section>},
    {id:'compare-report',label:'두 상품 비교',content:<section className="product-section" aria-labelledby="compare-report-title">
      <h2 id="compare-report-title">두 상품 비교</h2>
      {other && p.key !== other.key && <>
        <dl className="sample-pair-prices">
          {[p,other].map(({key}) => <div key={key}>
            <dt>{CAT_INFO[key].name}{key==='balju'?' 한 곳':''}</dt>
            <dd>{won(CAT_INFO[key].price)}</dd>
          </div>)}
        </dl>
        {difference && <p className="sample-difference">{difference}</p>}
        <a className="product-text-link" href="#compare-change">비교할 상품 바꾸기 ↓</a>
        <div className="sample-compare-results" aria-label="선택한 상품 비교">
          <ComparisonCard item={p} />
          <ComparisonCard item={other} />
        </div>
      </>}
      {other && p.key === other.key && <p role="status" className="sample-compare-message">같은 상품을 골랐어요. 두 번째 상품을 바꿔주세요.</p>}
      <form id="compare-change" key={p.slug+'-'+(other?.slug??'')} className="sample-compare-form" method="get" action="/samples#compare-report">
        <label>첫 번째 상품
          <select name="product" defaultValue={p.slug}>
            {choices.map(item => <option key={item.slug} value={item.slug}>{CAT_INFO[item.key].name}</option>)}
          </select>
        </label>
        <label>두 번째 상품
          <select name="compare" defaultValue={other?.slug ?? ''} required>
            <option value="">상품 선택</option>
            {choices.map(item => <option key={item.slug} value={item.slug}>{CAT_INFO[item.key].name}</option>)}
          </select>
        </label>
        <button className="product-primary" type="submit">고른 두 상품 비교하기</button>
      </form>
    </section>}
    ]}/>
    <div className="product-help-links"><Link href="/pricing">전체 가격표</Link><Link href="/faq">자주 묻는 질문</Link></div>
    <p className="product-caption product-disclaimer">명리 기반 참고·오락용 정보입니다. 예시의 점수·날짜·해석은 실제 사정률, 낙찰 확률 또는 사업 성과를 예측·보장하지 않습니다.</p>
  </main></div>;
}
