'use client';
import {useEffect,useState} from 'react';
import type {ReviewProduct} from '@/lib/reviews';
import ReviewCase from './ReviewCase';

export default function NextReview({product}:{product:ReviewProduct}) {
  const [review,setReview]=useState<React.ComponentProps<typeof ReviewCase>['review']>();
  useEffect(()=>{
    const controller=new AbortController();
    // 공개된 후기만 요청한다. 현재 리포트 주소와 구매자 쿠키는 보내지 않는다.
    fetch('/api/review?product='+product,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
      .then(response=>response.ok?response.json():null)
      .then(data=>{if(!controller.signal.aborted)setReview(data?.review);})
      .catch(()=>{});
    return ()=>controller.abort();
  },[product]);
  return <ReviewCase product={product} review={review}/>;
}
