'use client';
import Link from 'next/link';
import {useEffect,useRef} from 'react';
import {PRICE_ANNUAL,PRICE_OWNER,PRICE_SOLO,won} from '@/lib/constants';
import type {Journey} from '@/lib/funnel';
import {recordAction} from '@/lib/visit-client';
import styles from './HomeSetOffer.module.css';

// 화면에 1/4 이상 들어온 안내를 한 풀이에서 한 번만 센다. 백그라운드 탭은 보일 때까지 기다린다.
export function observeSetOffer(element:HTMLElement,reading:string,stage?:Journey['ownerStage']){
  if(typeof IntersectionObserver==='undefined')return;
  let shown=false,active=true;
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries) shown=e.isIntersecting && e.intersectionRatio>=0.25;
    check();
  },{threshold:0.25});
  function stop(){
    active=false;
    observer.disconnect();
    document.removeEventListener('visibilitychange',check);
    document.removeEventListener('focusin',check);
  }
  function check(){
    if(!active || !shown || document.visibilityState!=='visible' || document.querySelector('.checkout-overlay'))return;
    stop();
    recordAction('set_offer_view',{reading,stage});
  }
  observer.observe(element);
  document.addEventListener('visibilitychange',check);
  document.addEventListener('focusin',check);
  return stop;
}

export default function HomeSetOffer({journey}:{journey:Journey|null}){
  const ref=useRef<HTMLElement>(null);
  const reading=journey?.id,stage=journey?.ownerStage;
  useEffect(()=>{
    if(!ref.current || !reading)return;
    return observeSetOffer(ref.current,reading,stage);
  },[reading,stage]);
  return <aside className={styles.offer} ref={ref} data-set-offer aria-label="대표 세트 1인 안내">
    <strong>올해 사업운과 자금 계획도 궁금하시다면?</strong>
    <p>대표 사주 10년 + 한 해 사업운 + 90일 자금 계산표</p>
    <p><b>대표 세트 1인 <span>{won(PRICE_SOLO)}</span></b><br/>
      두 상품을 따로 구매할 때보다 <span>{won(PRICE_OWNER+PRICE_ANNUAL-PRICE_SOLO)} 절약</span></p>
    <p>대표 사주를 먼저 구매해도 같은 대표의 {won(PRICE_OWNER)} 구매 기록이 확인되면 <span>{won(PRICE_SOLO-PRICE_OWNER)} 추가</span>로 1인 세트를 볼 수 있어요.</p>
    <p>실제 차감액은 구매 기록과 주문 조건에 따라 달라져요.</p>
    <Link href="/product/strategy#strategy-credit" prefetch={false} data-set-offer-link
      onClick={()=>{if(reading)recordAction('set_offer_click',{reading,stage});}}>대표 세트 구성과 차감 조건 보기 →</Link>
  </aside>;
}
