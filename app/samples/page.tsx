import { ReadingArt } from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { PRODUCT_PAGES, productComparison, productPageBySlug, type ProductPage } from '@/lib/product-pages';
import { PRODUCT_GUIDES, productName, productOffers, sampleLabel } from '@/lib/product-guide';
import { coverKey, listings, partnerStart, shelf, startPrice } from '@/lib/offer-menu';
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

const priceSummary=(p:ProductPage)=>productOffers(p.key).map(o=>o.name+' '+won(o.price)).join(' / ');

function ComparisonCard({ item }: { item: ProductPage }) {
  const guide = PRODUCT_GUIDES[item.key];
  return <article className="sample-compare-card">
    <div>
      <h3>{sampleLabel(item.key)}</h3>
      <p>{guide.purpose}</p>
    </div>
    <div><h4>무료로 보는 내용</h4><p>{guide.freeSummary}</p></div>
    <div><h4>구매 후 보는 내용</h4>
      <p className="sample-cost">{priceSummary(item)} · 한 번 결제</p>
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
  const sameProduct = !!other && coverKey(p.key)===coverKey(other.key);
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
        <h2 id="sample-report-title">{productName(p.key)}{sampleLabel(p.key)!==productName(p.key)&&' · '+sampleLabel(p.key)}</h2>
        <p>{listings[coverKey(p.key)==='strategy'?'solo':coverKey(p.key)].detail}</p>
        <Preview k={p.key} />
        <div className="product-actions"><Link className="product-primary" href={p.href}>{guide.startLabel} →</Link>{p.key==='strategy'&&<Link className="product-secondary" href={partnerStart}>동업자 포함 무료로 시작 →</Link>}<Link className="product-secondary" href={`/product/${p.slug}`}>상품 소개와 준비할 정보 →</Link></div>
        {comparison && <Link className="product-text-link" href={comparison.href}>{sampleLabel(comparison.target.key)} 예시와 비교하기 →</Link>}
        <div><a className="product-text-link" href="#choose">다른 상품 예시 고르기</a></div>
      </section>},
      {id:'choose',label:'상품 선택',content:<section className="product-section" aria-labelledby="choose-title">
        <h2 id="choose-title">어떤 풀이가 궁금하세요?</h2>
        <nav className="sample-choices" aria-label="예시를 볼 상품 선택">
          {shelf.map(item => {
            const slug=item.href.split('/').pop();
            const current=item.key===coverKey(p.key)||(item.key==='gunghap'&&p.key==='duo');
            return <a key={item.key} href={item.key==='top1'?'#spot-example':`/samples?product=${slug}#sample-report`} aria-current={current?'true':undefined}>
              <span className="sample-choice-name">{'name' in item ? item.name : listings[item.key].name}{current&&<small>선택됨</small>}</span>
              <b className="sample-cost">{startPrice(item.key)}{(item.key==='balju'||item.key==='gunghap')?'부터':''}</b>
            </a>;
          })}
        </nav>
        <nav className="product-starts" aria-label="같은 메뉴의 다른 예시">
          <p>같은 메뉴에서 다른 예시도 읽어 보세요.</p>
          {choices.filter(item=>['sajeong','calendar_year','decade','newyear','duo'].includes(item.key)).map(item=>
            <a key={item.key} href={`/samples?product=${item.slug}#sample-report`}>{sampleLabel(item.key)}</a>)}
        </nav>
        <article id="spot-example" className="sample-excerpt">
          <h3>개운 명당 예시</h3>
          <p>가령 물 기운을 보완하고 싶고 걱정이 많은 날이라면, 물소리를 들으며 잠시 쉬어 갈 수 있는 계곡을 추천해요. 무료로 내 사주와 소원에 맞는 이유, 1위의 풍경과 2·3위 장소를 볼 수 있어요.</p>
          <p>1위 열람권 {won(listings.top1.price)}으로 한 사람의 소원 8가지에 맞는 1위 장소명과 2027년 월별 방문일을 확인하세요.</p>
          <Link className="product-text-link" href="/myeongdang">내 명당 무료로 찾아보기 →</Link>
        </article>
      <details className="product-faq">
        <summary>계약할 날짜와 한 해 계획, 어떤 풀이를 볼까요?</summary>
        <p><b>사업 택일 달력</b>에서 30일 투찰·계약 일정, 연간 일정표, 후보 날짜 비교를 함께 보세요.</p>
        <p><b>한 해 사업운</b>은 양력 2027년 신년 풀이와 지금부터 열두 절기월의 거래 사례, 질문 48개를 담습니다.</p>
      </details>
    </section>},
    {id:'compare-report',label:'두 풀이 비교',content:<section className="product-section" aria-labelledby="compare-report-title">
      <h2 id="compare-report-title">두 풀이 비교</h2>
      {other && p.key !== other.key && <>
        {sameProduct ? <p className="sample-difference">{priceSummary(p)} 한 번으로 두 풀이를 함께 봅니다.</p>
          : <dl className="sample-pair-prices">
            {[p,other].map(item => <div key={item.key}>
              <dt>{sampleLabel(item.key)}</dt>
              <dd>{item.key==='strategy'?startPrice('strategy'):won(listings[coverKey(item.key)].price)}</dd>
            </div>)}
          </dl>}
        {difference && <p className="sample-difference">{difference}</p>}
        <a className="product-text-link" href="#compare-change">비교할 풀이 바꾸기 ↓</a>
        <div className="sample-compare-results" aria-label="선택한 상품 비교">
          <ComparisonCard item={p} />
          <ComparisonCard item={other} />
        </div>
      </>}
      {other && p.key === other.key && <p role="status" className="sample-compare-message">같은 풀이를 골랐어요. 두 번째 풀이를 바꿔주세요.</p>}
      <form id="compare-change" key={p.slug+'-'+(other?.slug??'')} className="sample-compare-form" method="get" action="/samples#compare-report">
        <label>첫 번째 풀이
          <select name="product" defaultValue={p.slug}>
            {choices.map(item => <option key={item.slug} value={item.slug}>{sampleLabel(item.key)}</option>)}
          </select>
        </label>
        <label>두 번째 풀이
          <select name="compare" defaultValue={other?.slug ?? ''} required>
            <option value="">상품 선택</option>
            {choices.map(item => <option key={item.slug} value={item.slug}>{sampleLabel(item.key)}</option>)}
          </select>
        </label>
        <button className="product-primary" type="submit">고른 두 풀이 비교하기</button>
      </form>
    </section>}
    ]}/>
    <div className="product-help-links"><Link href="/pricing">전체 가격표</Link><Link href="/faq">자주 묻는 질문</Link></div>
    <p className="product-caption product-disclaimer">명리 기반 참고·오락용 정보입니다. 예시의 점수·날짜·해석은 실제 사정률, 낙찰 확률 또는 사업 성과를 예측·보장하지 않습니다.</p>
  </main></div>;
}
