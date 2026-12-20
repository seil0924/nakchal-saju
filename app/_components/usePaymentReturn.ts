'use client';
import {useEffect, type MutableRefObject} from 'react';

// 외부 결제창에서 뒤로 돌아오면 새 주문 대신 기존 결제 확인부터 안내한다.
export function usePaymentReturn(paying: MutableRefObject<boolean>, setBusy:(v:boolean)=>void, setRecovery:(v:boolean)=>void) {
  useEffect(()=>{
    function restored(event: PageTransitionEvent) {
      if (!event.persisted || !paying.current) return;
      paying.current=false;
      setBusy(false);
      setRecovery(true);
    }
    window.addEventListener('pageshow',restored);
    return ()=>window.removeEventListener('pageshow',restored);
  },[paying,setBusy,setRecovery]);
}
