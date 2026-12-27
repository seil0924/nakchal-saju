'use client';
import {trackPassReturn} from '@/lib/funnel-client';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { paymentReturnState } from '@/lib/payment-status';
import PaymentReturnNotice from './PaymentReturnNotice';

export default function PayNotice() {
  return <Suspense fallback={null}><ReturnNotice /></Suspense>;
}

function ReturnNotice() {
  const pathname = usePathname();
  const search = useSearchParams();
  const key = pathname + '?' + search.toString();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const state = paymentReturnState(search.get('paid'), search.get('why'));
  useEffect(()=>{
    if(search.get('paid')!=='0' || !state)return;
    const cat=pathname==='/myeongdang'?'myeongdangTop':pathname==='/balju'?'baljuPass':pathname==='/bokchae'?'bokchae':null;
    if(cat)trackPassReturn(cat,state==='cancelled'?'payment_cancel':state==='pending'?'payment_pending':'payment_error');
  },[pathname,search,state]);
  // These pages verify access or show their own payment guidance.
  if (!state || dismissed === key || pathname.startsWith('/report/') || pathname === '/thanks' || pathname === '/bokchae'
    // 명당 1위 열람권은 명당 화면이 권한을 다시 확인해 결과를 직접 알린다.
    || (pathname === '/myeongdang' && search.get('paid') === '1')) return null;
  // Keep callback parameters: reloading must not erase an unresolved result.
  return <div className="paytoast">
    <PaymentReturnNotice state={state} onClose={() => setDismissed(key)} />
  </div>;
}
