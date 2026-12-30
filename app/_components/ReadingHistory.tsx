'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {listVault,myReports,type VaultItem} from '@/lib/vault';
import {getScope,scopedKey} from '@/lib/scope';
import {calendarOffer,ownerOffer} from '@/lib/offers';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {isLegacyOwner,itemProduct,overlapsBundle,purchasesFor,vaultTitle,yearOverlap} from '@/lib/product-access';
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

type HistoryProps={cat:CatKey;solo?:boolean};
export default function ReadingHistory(props:HistoryProps) {
  const items=useReports();
  return <ReadingHistoryNotice {...props} items={items}/>;
}

// 무료 결과에서는 보유 상품 안내와 세트 제안 여부를 한 번 조회한 목록으로 판단한다.
export function ReadingHistoryNotice({cat,solo=false,items}:HistoryProps & {items:VaultItem[]|undefined}) {
  if(!items) return null;
  const records=purchasesFor(cat,items,solo);
  const found=records[0];
  if(found) return <aside className="reading-history" aria-label="기존 구매 확인">
    <strong>보유 중 · {itemProduct(found)==='strategy'&&cat!=='strategy'?vaultTitle(found)+'에 포함된 풀이입니다.':'이 상품을 구매한 기록이 있어요.'}</strong>
    <p>{ownerOffer(cat)?'같은 분의 같은 사업 상황이라면 구매한 책에서 일곱 고민과 10년 재물운을 함께 읽을 수 있어요.':
      calendarOffer(cat)?'구매한 달력에는 투찰과 계약 일정, 연간 일정표가 함께 있어요. 후보일을 새로 비교할 때는 같은 정보로 조회하고 추가 금액이 0원인지 확인하세요.':
      cat==='annual'||cat==='newyear'?'2027년 신년 풀이와 처음 풀이한 절기월부터 열두 달을 한 권에서 확인하세요.':
      cat==='duo'?'두 분의 정보가 같다면 예전에 구매한 궁합을 그대로 읽으세요. 추가 비용은 없습니다.':
      '같은 대상이라면 다시 결제할 필요가 없어요.'}</p>
    {records.length>1
      ? <Link href="/vault">보관함에서 구매한 풀이 {records.length}건 확인하기 →</Link>
      : <Link href={'/report/'+encodeURIComponent(found.id)}>구매한 풀이 다시 열기 →</Link>}
  </aside>;
  if(ownerOffer(cat) && items.some(i=>i.unlocked&&isLegacyOwner(i)))return <aside className="reading-history" aria-label="기존 대표 사주 확인">
    <strong>이전에 구매한 대표 사주가 있어요.</strong>
    <p>기존 풀이는 그대로 읽을 수 있어요. 10년 풀이를 추가하려면 같은 정보로 조회하고 주문 화면에서 기존 결제액이 빠졌는지 확인하세요.</p>
    <Link href="/vault">이전 대표 사주 확인하기 →</Link>
  </aside>;
  if(cat==='gunghap' && purchasesFor('duo',items).length)return <aside className="reading-history" aria-label="동업 심층에 포함된 궁합">
    <strong>동업 심층에 두 사람의 기본 궁합도 들어 있어요.</strong>
    <p>같은 두 분이라면 보관함에서 확인하세요. 상대 회사와의 공동도급은 설립일을 넣어 따로 봅니다.</p>
    <Link href="/vault">구매한 궁합 확인하기 →</Link>
  </aside>;
  const year=yearOverlap(cat,items);
  if(year) return <aside className="reading-history" aria-label="기간이 겹치는 풀이 확인">
    <strong>{vaultTitle(year)} 구매 기록이 있어요.</strong>
    <p>기간이 일부 겹칩니다. 사업 택일 달력에서는 실제 일정을 비교하고, 한 해 사업운에서는 열두 달의 사례와 2027년 신년 풀이를 읽어요.</p>
    <Link href={'/report/'+encodeURIComponent(year.id)}>구매한 풀이 다시 열기 →</Link>
  </aside>;
  if(cat!=='strategy')return null;
  const owned=overlapsBundle(items,solo);
  if(!owned.length)return null;
  return <aside className="reading-history" aria-label="겹치는 상품 확인">
    <strong>이미 구매한 풀이가 포함돼요</strong>
    <p>{owned.map(c=>CAT_INFO[c].name).join(' · ')} 구매 기록이 있습니다. 같은 대표의 구매액을 한 종류당 한 번씩 세트 가격 한도에서 차감해요. {!solo && '궁합은 상대도 같아야 해요. '}주문 확인 화면에서 실제 금액을 확인하세요.</p>
    <Link href="/vault">보관함에서 먼저 확인하기 →</Link>
  </aside>;
}
