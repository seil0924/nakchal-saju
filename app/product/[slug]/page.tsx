import StrategyPrice from '@/app/_components/StrategyPrice';
import CashRunwaySample from '@/app/_components/CashRunwaySample';
import { purchaseGuide } from '@/lib/purchase-guide';
import ReportCover from '@/app/_components/ReportCover';
import ReviewStrip from '@/app/_components/ReviewStrip';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import './product.css';
import SiteTop from '@/app/_components/SiteTop';
import { PRODUCT_PAGES, productComparison, productPageBySlug } from '@/lib/product-pages';
import { PRODUCT_GUIDES, productOffers, productName, sampleLabel } from '@/lib/product-guide';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import Preview from './Preview';
import StartOptions from './StartOptions';
import { coverKey, listings } from '@/lib/offer-menu';
import TopicPanels from '../TopicPanels';
import OfferSummary from './OfferSummary';
import OwnerTopics from '@/app/_components/OwnerTopics';
import type { Metadata } from 'next';
import { ogCard, ogCardUrl } from '@/lib/og';

export const revalidate = 600;

export function generateStaticParams() {
  return PRODUCT_PAGES.map(({ slug }) => ({ slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = productPageBySlug(decodeURIComponent(params.slug));
  if (!p) return { title: '낙찰사주' };
  const title = [productName(p.key),sampleLabel(p.key)].filter((v,i,a)=>a.indexOf(v)===i).join(' · ')+' · 무료 범위와 예시';
  const description = `${PRODUCT_GUIDES[p.key].purpose}. 준비할 정보와 무료·유료 범위, 풀이 예시를 먼저 확인하세요.`;
  const card = { seal: '命', k: '낙찰사주 · 상품 안내', t: CAT_INFO[p.key].name, s: '무료 범위 · 상세 풀이 · 리포트 예시' };
  return {
    title, description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title, description, url: `https://nakchalsaju.com/product/${p.slug}`, type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(card) },
    twitter: { card: 'summary_large_image', title, description, images: [ogCardUrl(card)] },
  };
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  const slug = decodeURIComponent(params.slug);
  const p = productPageBySlug(slug);
  if (!p) notFound();
  if (p.slug !== slug) permanentRedirect(`/product/${p.slug}`);
  const guide = PRODUCT_GUIDES[p.key];
  const name = productName(p.key);
  const canonicalKey=coverKey(p.key);
  const price=CAT_INFO[p.key].price;
  const bundled = canonicalKey==='daepyo' || p.key==='duo' || canonicalKey==='annual';
  const comparison = productComparison(p);
  const compareHref = comparison?.href ?? `/samples?product=${p.slug}#compare-report`;
  const compareLabel = comparison ? sampleLabel(comparison.target.key) + (canonicalKey===coverKey(comparison.target.key)?'도 함께 보기':'와 비교하기') : '다른 상품과 비교하기';
  const offers = productOffers(p.key).map(({name,price}) => ({
    '@type':'Offer', name, price, priceCurrency:'KRW', url:`https://nakchalsaju.com/product/${p.slug}`,
  }));
  const ld = {
    '@context': 'https://schema.org', '@type': 'Service',
    '@id': `https://nakchalsaju.com/product/${p.slug}#service`,
    name, description: guide.purpose, url: `https://nakchalsaju.com/product/${p.slug}`,
    provider: { '@id': 'https://nakchalsaju.com/#org' },
    offers: offers.length === 1 ? offers[0] : offers,
  };
  return <div className="app"><SiteTop /><main className="product-page" id="main-content" tabIndex={-1}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    <header className="product-heading">
      <div className="moon-cover">
      <ReportCover item={p.key} />
      <h1>{name}</h1><p className="product-lead">{p.key==='strategy'?'혼자 보는 대표 세트와 동업자 포함, 어느 쪽이 맞을까요?':purchaseGuide[p.key].question}</p>
      </div>
      <div className="product-overview"><div><span>무료 · 0원</span><b>{guide.freeSummary.replace(/ 무료$/,'')}</b></div>
        {p.key==='balju' ? <div><span>궁합 상세 · 한 번 결제</span><b>한 곳 {won(price)} 또는 전체 {won(listings.pass.price)}</b><small>서로 다른 발주처를 {Math.ceil(listings.pass.price/price)}곳 이상 보면 전체가 저렴해요.</small></div>
          : p.key==='strategy' ? <div><span>1인 {won(listings.solo.price)} · 동업자 포함 {won(price)}</span><b>{listings.solo.detail}</b><small>{listings.strategy.detail}</small></div>
          : <div><span>유료 · {won(price)} 한 번 결제</span><b>{purchaseGuide[p.key].benefit}</b>
              <small>{p.key==='gunghap'||p.key==='duo'?'회사 간 협정은 기본까지, 동업 심층은 두 사람에게만 적용해요.':listings[canonicalKey].detail}</small></div>}
      </div>
      <StartOptions page={p} />
      <p className="product-caption">무료 풀이는 카드 등록 없이 볼 수 있어요.</p>
    </header>
    <TopicPanels key={p.slug} label="상품 안내" panels={[
      {id:'example',label:'풀이 예시',content:<section className="product-section" aria-labelledby="example-title">
        <h2 id="example-title">상세 풀이에서 더 읽을 수 있는 내용</h2>
        <Preview k={p.key} />
        <Link className="product-text-link" href={compareHref}>{compareLabel} →</Link>
      </section>},
      {id:'scope',label:'무료·유료',content:<section className="product-section" aria-labelledby="scope-title">
        <h2 id="scope-title">한 번 결제하면 어디까지 열리나요?</h2>
        <div className="product-scope-grid">
          <article className="product-scope free"><h3>무료로 보는 내용</h3><ul>{p.free.map(x => <li key={x}>{x}</li>)}</ul></article>
          <article className="product-scope paid"><h3>구매하면 추가되는 내용</h3><ul>{p.paid.map(x => <li key={x}>{x}</li>)}</ul></article>
        </div>
        <p className="product-caption">{guide.scope}</p>
        {bundled && <>
          <p className="product-caption">이 풀이가 포함된 대표 세트를 이미 샀다면 <Link href="/vault">보관함에서 다시 보세요.</Link> 나중에 세트로 바꿀 때는 확인된 단품 결제액만큼 차감해요.</p>
          {canonicalKey==='daepyo' && <>
            <p><b>대표 세트에는 90일 자금표가 더 있어요.</b> 대표 사주 단품에는 포함되지 않아요.</p>
            <CashRunwaySample ownerIntro/>
          </>}
          <Link className="product-text-link" data-strategy-credit-link href="/product/strategy#strategy-credit">대표 세트 구성과 차감 조건 보기 →</Link>
        </>}
        {p.key==='daepyo' && <OwnerTopics />}
      </section>},
      {id:'prepare',label:'준비 정보',content:<section className="product-section" aria-labelledby="prepare-title">
        <h2 id="prepare-title">시작 전에 준비하세요</h2>
        <ul className="product-list">{guide.prepare.map(x => <li key={x}>{x}</li>)}</ul>
        <Link className="product-text-link" href="/pricing#steps">처음 이용하는 방법 보기 →</Link>
        {p.faq.map(([q,a])=><details className="product-faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <div className="product-help-links"><Link href="/method">계산 방법</Link><Link href="/review">이용 후기</Link><Link href="/faq">자주 묻는 질문</Link></div>
      </section>},
      {id:'purchase',label:'구매 안내',content:<section className="product-section" aria-labelledby="purchase-title">
        <h2 id="purchase-title">결제와 다시 보기</h2>
        <OfferSummary k={p.key} />
        {p.key==='strategy' && <StrategyPrice />}
        <ol className="product-list">
          <li>무료 결과를 읽고 추가로 열리는 내용을 확인합니다.</li>
          <li>{p.key==='strategy'?'대표 정보와 선택한 세트, 기존 구매액 차감 내역과 남은 금액을 확인합니다. 0원이면 카드 결제 없이 열립니다.':'결제 화면에서 상품·대상과 구매자 정보를 확인합니다.'}</li>
          <li>카드 결제가 승인되면 상세 풀이가 열립니다. 이후에는 보관함에서 다시 읽으세요.</li>
        </ol>
        <p>결제 후 열리지 않으면 다시 결제하지 말고 구매 기록을 먼저 확인하세요.</p>
        <div className="product-help-links"><Link href="/vault">내 사주 보관함</Link><Link href="/find">구매 기록 찾기</Link><Link href="/refund">환불 기준</Link><Link href="/contact?topic=pay#write">결제 문의</Link></div>
      </section>}
    ]} />
    {canonicalKey!=='strategy' && <ReviewStrip products={[canonicalKey]}/>}
    <div className="product-actions">
      <Link className="product-primary" href={p.href}>{guide.startLabel} →</Link>
      {p.key==='strategy' && <Link className="product-secondary" href="/reading?cat=strategy">동업자 포함 무료로 시작 →</Link>}
      <Link className="product-secondary" href="/pricing">전체 가격표</Link>
    </div>
    <p className="product-caption product-disclaimer">명리 기반 참고·오락용 정보입니다. 사정률·낙찰 확률이나 사업 성과를 예측·보장하지 않으며, 실제 입찰·계약·투자 판단의 근거를 대신하지 않습니다.</p>
  </main></div>;
}
