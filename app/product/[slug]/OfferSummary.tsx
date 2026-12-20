import { productOffers, type ProductGuideKey } from '@/lib/product-guide';
import { won } from '@/lib/constants';

export default function OfferSummary({ k }: { k:ProductGuideKey }) {
  const offers = productOffers(k);
  return <>
    {offers.length > 1 && <p>한 곳과 전체 패스 중 하나만 고르세요. 패스에는 한 곳의 상세 풀이도 포함됩니다.</p>}
    {offers.map(offer => <div className="product-price" key={offer.name}>
      <div><b>{offer.name}</b><span>한 번 결제 · 부가세 포함 · 자동 갱신 없음</span></div>
      <strong>{won(offer.price)}</strong>
    </div>)}
  </>;
}
