import type { ProductGuideKey } from '@/lib/product-guide';
import { PRODUCT_GUIDES } from '@/lib/product-guide';

export default function Preview({ k }: { k: ProductGuideKey }) {
  const { sample } = PRODUCT_GUIDES[k];
  return <div className="product-excerpts">
    <p className="sample-notice">가상의 사례로 짧게 풀었습니다. 실제 내용은 사주에 따라 달라집니다.</p>
    <div className="sample-excerpt-grid">
      {(['free', 'paid'] as const).map(kind => <article className={'sample-excerpt ' + kind} key={kind}>
        <span className="sample-label">{kind === 'free' ? '무료 기본 풀이 예시' : '유료 상세 풀이 예시'}</span>
        <h3>{sample[kind].title}</h3>
        {sample[kind].lines.map(line => <p key={line}>{line}</p>)}
      </article>)}
    </div>
  </div>;
}
