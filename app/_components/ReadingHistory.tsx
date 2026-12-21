'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {listVault,myReports,type VaultItem} from '@/lib/vault';
import {getScope,scopedKey} from '@/lib/scope';
import {kstYmd} from '@/lib/kst';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {itemProduct,overlapsBundle,purchasesFor,yearOverlap} from '@/lib/product-access';
import './reading-history.css';

export function useReports() {
  const [items,setItems]=useState<VaultItem[]>();
  useEffect(()=>{
    let latest=0;
    const read=()=>{
      const version=++latest;
      if (getScope()==='guest') setItems(listVault());
      else myReports().then(list=>{ if(version===latest)setItems(list); });
    };
    function restore(e:PageTransitionEvent){ if(e.persisted)read(); }
    function changed(e:StorageEvent){ if(!e.key || e.key===scopedKey('nakchal_vault_v1'))read(); }
    read();
    window.addEventListener('storage',changed);
    window.addEventListener('pageshow',restore);
    return ()=>{ latest++; window.removeEventListener('storage',changed); window.removeEventListener('pageshow',restore); };
  },[]);
  return items;
}

export default function ReadingHistory({cat}:{cat:CatKey}) {
  const items=useReports();
  if(!items) return null;
  const records=purchasesFor(cat,items);
  const found=records[0];
  if(found) return <aside className="reading-history" aria-label="기존 구매 확인">
    <strong>{itemProduct(found)==='strategy'&&cat!=='strategy'?'종합 사업가 사주에 포함된 풀이입니다.':'이 상품을 구매한 기록이 있어요.'}</strong>
    <p>{cat==='daepyo'?'같은 분의 같은 사업 상황이라면 한 권에서 일곱 고민을 모두 읽을 수 있어요. 다시 결제할 필요가 없습니다.':
      cat==='duo'?'두 분의 정보가 같다면 예전에 구매한 궁합을 그대로 읽으세요. 추가 비용은 없습니다.':
      '같은 대상이라면 다시 결제할 필요가 없어요.'}</p>
    {records.length>1
      ? <Link href="/vault">보관함에서 구매한 풀이 {records.length}건 확인하기 →</Link>
      : <Link href={'/report/'+encodeURIComponent(found.id)}>구매한 풀이 다시 열기 →</Link>}
  </aside>;
  const year=yearOverlap(cat,items,kstYmd());
  if(year) return <aside className="reading-history" aria-label="기간이 겹치는 풀이 확인">
    <strong>{CAT_INFO[itemProduct(year)!].name} 구매 기록이 있어요.</strong>
    <p>{cat==='newyear'?'신년 사업운은 2027년 1월부터 12월까지를 따로 다룹니다.':
      cat==='annual'?'연간 사업운 분석은 이번 절기월부터 열두 달을 다룹니다.':
      '연간 캘린더는 이번 달부터 열두 달의 일정을 다룹니다.'} 기간이 일부 겹칠 수 있으니 구매한 풀이를 먼저 확인하세요.</p>
    <Link href={'/report/'+encodeURIComponent(year.id)}>구매한 풀이 다시 열기 →</Link>
  </aside>;
  if(cat!=='strategy')return null;
  const owned=overlapsBundle(items);
  if(!owned.length)return null;
  return <aside className="reading-history" aria-label="겹치는 상품 확인">
    <strong>이미 구매한 풀이가 포함돼요</strong>
    <p>{owned.map(c=>CAT_INFO[c].name).join(' · ')} 구매 기록이 있습니다. 같은 대표의 단품 구매액은 한 종류당 한 번씩, 종합 가격 한도에서 차감돼요. 궁합은 상대도 같아야 해요. 주문 확인 화면에서 실제 금액을 확인하세요.</p>
    <Link href="/vault">보관함에서 먼저 확인하기 →</Link>
  </aside>;
}
