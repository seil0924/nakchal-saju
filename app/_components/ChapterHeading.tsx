import { won } from '@/lib/constants';
import type { Access } from '@/lib/reading-order';
import './chapters.css';

const headings = { free: '무료 풀이', included: '열린 상세 풀이', locked: '유료 상세 풀이', pending: '준비 중인 풀이' };
export default function ChapterHeading({ access, count, product }: {
  access: Access; count: number; product?: { name: string; price: number } | null;
}) {
  return <div className={'chapter-heading chapter-' + access + ' no-print'}>
    <h3>{headings[access]} <span>{count}장</span></h3>
    {access === 'locked' && (product
      ? <p><b>{product.name} · {won(product.price)}</b> 장별 추가 결제 없이 아래 {count}장이 모두 열려요.</p>
      : <p>장마다 연결된 상품을 확인하세요. 상품별로 구매할 수 있어요.</p>)}
  </div>;
}
