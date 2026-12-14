'use client';
import { useEffect } from 'react';

// 결제 확인 응답 직후에는 긴 본문이 아직 화면에 반영되기 전일 수 있다.
// 안내와 구매 본문을 그린 뒤, 결제창의 포커스 복원이 끝났을 때 한 번만 이동한다.
export function usePurchaseNotice(visible:boolean, id:'purchase-success'|'purchase-status') {
  useEffect(()=>{
    if(!visible) return;
    const frame=requestAnimationFrame(()=>{
      const notice=document.getElementById(id);
      notice?.focus({preventScroll:true});
      (notice?.closest('.paid-book') ?? notice)?.scrollIntoView({block:'start',behavior:'instant'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[visible,id]);
}
