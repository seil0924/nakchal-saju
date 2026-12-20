'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {listVault,myReports,type VaultItem} from '@/lib/vault';
import {getScope} from '@/lib/scope';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {overlapsBundle,purchaseFor} from '@/lib/product-access';
import './reading-history.css';

export function useReports() {
  const [items,setItems]=useState<VaultItem[]>();
  useEffect(()=>{
    let active=true;
    const read=()=>{
      if (getScope()==='guest') setItems(listVault());
      else myReports().then(list=>{ if(active)setItems(list); });
    };
    function restore(e:PageTransitionEvent){ if(e.persisted)read(); }
    read();
    window.addEventListener('storage',read);
    window.addEventListener('pageshow',restore);
    return ()=>{ active=false; window.removeEventListener('storage',read); window.removeEventListener('pageshow',restore); };
  },[]);
  return items;
}

export default function ReadingHistory({cat}:{cat:CatKey}) {
  const items=useReports();
  if(!items) return null;
  const found=purchaseFor(cat,items);
  if(found) return <aside className="reading-history" aria-label="기존 구매 확인">
    <strong>{found.cat==='strategy'&&cat!=='strategy'?'종합 사업가 사주에 포함된 풀이입니다.':'이 상품을 구매한 기록이 있어요.'}</strong>
    <p>같은 대상이라면 다시 결제할 필요가 없어요.</p>
    <Link href={'/report/'+encodeURIComponent(found.id)}>구매한 풀이 다시 열기 →</Link>
  </aside>;
  if(cat!=='strategy')return null;
  const owned=overlapsBundle(items);
  if(!owned.length)return null;
  return <aside className="reading-history" aria-label="겹치는 상품 확인">
    <strong>이미 구매한 풀이가 포함돼요</strong>
    <p>{owned.map(c=>CAT_INFO[c].name).join(' · ')} 구매 기록이 있습니다. 종합 상품을 구매해도 기존 결제액은 차감되지 않아요.</p>
    <Link href="/vault">보관함에서 먼저 확인하기 →</Link>
  </aside>;
}
