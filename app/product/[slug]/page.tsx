import StrategyPrice from '@/app/_components/StrategyPrice';
import { purchaseGuide } from '@/lib/purchase-guide';
import { ReadingArt } from '@/app/_components/Mascot';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import './product.css';
import SiteTop from '@/app/_components/SiteTop';
import { PRODUCT_PAGES, productComparison, productPageBySlug } from '@/lib/product-pages';
import { PRODUCT_GUIDES, productOffers, productPrice } from '@/lib/product-guide';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import Preview from './Preview';
import OfferSummary from './OfferSummary';
import OwnerTopics from '@/app/_components/OwnerTopics';
import type { Metadata } from 'next';
import { ogCard, ogCardUrl } from '@/lib/og';

export function generateStaticParams() {
  return PRODUCT_PAGES.map(({ slug }) => ({ slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = productPageBySlug(decodeURIComponent(params.slug));
  if (!p) return { title: '낙찰사주' };
  const title = `${CAT_INFO[p.key].name} · 내용·무료 범위·리포트 예시`;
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
  const name = CAT_INFO[p.key].name;
  const bundled = p.key==='daepyo' || p.key==='duo' || p.key==='annual';
  const comparison = productComparison(p);
  const compareHref = comparison?.href ?? `/samples?product=${p.slug}#compare-report`;
  const compareLabel = comparison ? CAT_INFO[comparison.target.key].name + ' 상품과 비교하기' : '다른 상품과 비교하기';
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
    <nav className="product-breadcrumb" aria-label="상품 안내"><Link href="/more">전체 메뉴</Link><span aria-hidden="true">/</span><Link href="/samples">상품별 예시·비교</Link><span aria-hidden="true">/</span><span aria-current="page">{name}</span></nav>
    <header className="product-heading">
      <div className="moon-cover">
      <ReadingArt category={p.key} />
      <h1>{name}</h1><p className="product-lead">{purchaseGuide[p.key].question}</p>
      </div>
      <div className="product-overview"><div><span>무료 · 0원</span><b>{guide.freeSummary.replace(/ 무료$/,'')}</b></div>
        {p.key==='balju' ? <div><span>상세 풀이 · 1회 결제</span><b>한 곳 {won(CAT_INFO.balju.price)} 또는 전체 패스 {won(productPrice(p.key))}</b><small>기본 궁합을 본 뒤 필요한 범위만 선택하세요.</small></div>
          : <div><span>유료 · {won(productPrice(p.key))} 한 번 결제</span><b>{purchaseGuide[p.key].benefit}</b><small>{p.key==='strategy'?'이미 산 구성 상품이 있다면 차액만 내세요. 아래에서 조건을 확인할 수 있어요.':'승인 즉시 같은 리포트에 열려요. 내 사주 보관함에서 다시 볼 수 있어요.'}</small></div>}
      </div>
      {p.key==='strategy' && <StrategyPrice />}
      <div className="product-actions"><Link className="product-primary" href={p.href}>{guide.startLabel} →</Link><Link className="product-secondary" href="#example">내용 예시 먼저 읽기 ↓</Link></div>
      <p className="product-caption">무료 풀이에는 카드가 필요 없어요. 상세 풀이를 고른 뒤 카드사에서 승인할 때만 결제됩니다.</p>
    </header>
    <nav className="product-jumps" aria-label="상품 내용 바로가기"><a href="#scope">무료·유료 범위</a><a href="#prepare">준비할 정보</a><a href="#purchase">구매·다시 보기</a></nav>
    {p.key === 'daepyo' && <OwnerTopics />}
    <section className="product-section" id="example" aria-labelledby="example-title"><h2 id="example-title">내 풀이에 무엇이 더 나오나요?</h2><Preview k={p.key} /><Link className="product-text-link" href={compareHref}>{compareLabel} →</Link></section>
    <section className="product-section" id="scope" aria-labelledby="scope-title"><h2 id="scope-title">무료와 유료, 여기서 나뉩니다</h2><div className="product-scope-grid"><article className="product-scope free"><span className="sample-label">결제 없이 확인</span><h3>무료로 보는 내용</h3><ul>{p.free.map(x => <li key={x}>{x}</li>)}</ul></article><article className="product-scope paid"><span className="sample-label">{p.key==='balju'?'한 곳 또는 전체 패스':won(productPrice(p.key))+' 한 번 결제'}</span><h3>구매하면 추가되는 내용</h3><ul>{p.paid.map(x => <li key={x}>{x}</li>)}</ul></article></div><p className="product-caption">{guide.scope}</p>
      {bundled && <p className="product-caption">이 풀이는 종합 사업가 사주에도 들어 있어요. 같은 대상의 종합을 이미 샀다면 <Link className="product-text-link" href="/vault">보관함에서 다시 보세요.</Link> 나중에 종합으로 바꿀 때는 확인된 단품 결제액만큼 차감해요. <Link className="product-text-link" href="/product/strategy">종합 구성과 차감 조건 보기 →</Link></p>}
    </section>
    <section className="product-section" id="prepare" aria-labelledby="prepare-title"><h2 id="prepare-title">시작 전에 이것만 준비하세요</h2><ul className="product-list">{guide.prepare.map(x => <li key={x}>{x}</li>)}</ul><p className="product-caption">화면에서 필요한 정보를 차례로 안내합니다.</p><Link className="product-text-link" href="/pricing#steps">처음 이용하는 방법 보기 →</Link></section>
    <section className="product-section" id="purchase" aria-labelledby="purchase-title"><h2 id="purchase-title">구매 전에 확인해주세요</h2><OfferSummary k={p.key} /><ol className="product-list"><li>무료 결과를 읽고 추가로 열리는 내용을 확인합니다.</li><li>{p.key==='strategy'?'대표와 동업자 정보, 기존 구매액 차감 내역과 남은 금액을 확인합니다. 0원이면 카드 결제 없이 열립니다.':'결제 화면에서 상품·대상과 구매자 정보를 확인합니다.'}</li><li>상세 풀이가 열리면 보관함이나 구매 기록에서 다시 읽을 수 있어요.</li></ol>
      <div className="product-actions"><Link className="product-primary" href={p.href}>{guide.startLabel} →</Link></div>
      <div className="product-help-links"><Link href="/vault">내 사주 보관함</Link><Link href="/find">구매한 리포트·패스 찾기</Link><Link href="/refund">환불 기준·요청 방법</Link></div><p className="product-caption">결제 후 열리지 않으면 위의 구매 기록을 먼저 확인해 주세요. 다시 결제하실 필요는 없어요.</p><Link className="product-text-link" href="/contact?topic=pay#write">결제 문제 문의하기 →</Link></section>
    <section className="product-section" aria-labelledby="questions-title"><h2 id="questions-title">이 상품에서 많이 묻는 질문</h2>{p.faq.map(([q, a]) => <details className="product-faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}<Link className="product-text-link" href="/faq">입력·결제·환불 자주 묻는 질문 더 보기 →</Link></section>
    <section className="product-section"><h2>풀이의 근거가 궁금하다면</h2>
      <p>명리 계산 방식과 실제 이용자가 공개에 동의한 후기를 살펴보세요. 구매 확인 표시는 리포트 구매 이력을 확인한 경우에만 붙습니다.</p>
      <div className="product-actions"><Link className="product-secondary" href="/method">계산 방법 보기</Link><Link className="product-secondary" href="/review">이용 후기 보기</Link></div>
    </section>
    <section className="product-section product-ending"><h2>내 정보로 확인해볼까요?</h2><p>먼저 무료 풀이를 읽어보세요. 상세 풀이는 그다음에 선택할 수 있어요.</p><div className="product-actions"><Link className="product-primary" href={p.href}>{guide.startLabel} →</Link><Link className="product-secondary" href={compareHref}>{compareLabel} →</Link></div></section>
    <p className="product-caption product-disclaimer">명리 기반 참고·오락용 정보입니다. 사정률·낙찰 확률이나 사업 성과를 예측·보장하지 않으며, 실제 입찰·계약·투자 판단의 근거를 대신하지 않습니다.</p>
  </main></div>;
}
