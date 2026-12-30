'use client';
import {useEffect,useState} from 'react';
import {reviewProducts,type ReviewProduct} from '@/lib/reviews';

// 이미 제출한 다른 탭에서 돌아와도 다시 권하지 않는다. 작성 여부는 공개 후기 조회와 분리한다.
export default function useReviewedProducts(enabled:boolean) {
  const [products,setProducts]=useState<ReviewProduct[]>();
  useEffect(()=>{
    if(!enabled)return;
    let controller:AbortController;
    function check(){
      controller?.abort();
      const {signal}=controller=new AbortController();
      fetch('/api/review/status',{signal,cache:'no-store',referrerPolicy:'no-referrer'})
        .then(r=>r.ok?r.json():null)
        .then(data=>{
          if(!signal.aborted && Array.isArray(data?.products))setProducts(reviewProducts.filter(k=>data.products.includes(k)));
        }).catch(()=>{});
    }
    check();
    window.addEventListener('pageshow',check);
    const refresh=(event:StorageEvent)=>{
      if(event.key?.startsWith('nk_review'))setProducts(old=>old?.slice());
    };
    window.addEventListener('storage',refresh);
    return ()=>{
      controller?.abort();
      window.removeEventListener('pageshow',check);
      window.removeEventListener('storage',refresh);
    };
  },[enabled]);
  return products;
}
