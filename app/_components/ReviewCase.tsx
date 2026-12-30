import Link from 'next/link';
import {caseAnswers,reviewBadge,stars,type Review,type ReviewProduct} from '@/lib/reviews';
import styles from './ReviewCase.module.css';

type PublicCase=Pick<Review,'nickname'|'rating'|'verifiedBuyer'|'product'|'caseAnswers'|'publicAnswers'>;

export default function ReviewCase({review,product}:{review?:PublicCase;product:ReviewProduct}) {
  if(!review?.verifiedBuyer || review.product!==product)return null;
  const answers=caseAnswers(review.caseAnswers?.chapter,review.caseAnswers?.difference);
  if(!answers && !review.publicAnswers?.length)return null;
  return <aside className={styles.review} aria-label={reviewBadge(review)+' 후기'}>
    <strong>{reviewBadge(review)}</strong>
    {answers?<dl>
      <dt>직접 읽은 장</dt>
      <dd>{answers.chapter}</dd>
      <dt>무료와 달랐던 점</dt>
      <dd>{answers.difference}</dd>
    </dl>:review.publicAnswers.map(({topic,value})=><dl key={topic}><dt>{topic}</dt><dd>{value}</dd></dl>)}
    <footer>{review.nickname} · <span aria-label={'별점 5점 중 '+review.rating+'점'}>{stars(review.rating)}</span>
      <Link href="/review">전체 후기 보기 →</Link>
    </footer>
  </aside>;
}
