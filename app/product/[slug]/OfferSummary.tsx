import { productOffers, type ProductGuideKey } from '@/lib/product-guide';
import { won } from '@/lib/constants';

export default function OfferSummary({ k }: { k:ProductGuideKey }) {
  const offers = productOffers(k);
  return <>
    {k==='balju' && <p>한 곳과 전체 중 하나만 고르세요. 같은 대표가 구매한 서로 다른 발주처의 결제액을 한 곳당 한 번씩 뺍니다.</p>}
    {k==='strategy' && <p>혼자 읽으려면 1인 세트를 고르세요. 동업자 포함은 1인 세트에 심층 궁합과 공동 실행안을 더합니다.</p>}
    {(k==='gunghap'||k==='duo') && <p>회사 간 협정은 기본까지 봅니다. 같은 두 사람이 기본에서 심층으로 바꾸면 {won(offers[1].price-offers[0].price)}만 더 내요.</p>}
    {offers.map(offer => <div className="product-price" key={offer.name}>
      <div><b>{offer.name}</b><span>한 번 결제 · 부가세 포함 · 자동 갱신 없음</span></div>
      <strong>{won(offer.price)}</strong>
    </div>)}
  </>;
}
