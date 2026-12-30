'use client';
import { TigerLoader } from '@/app/_components/TigerMotion';
import { Fragment, useState, useEffect } from 'react';
import ReportCover from '@/app/_components/ReportCover';
import Link from 'next/link';
import { vaultTitle } from '@/lib/product-access';
import { listVault, myReports, type VaultItem } from '@/lib/vault';
import {readPosition} from '@/lib/book-position';
import {enoughReading,finishedReview} from '@/lib/review-progress';
import useReviewedProducts from '@/app/_components/useReviewedProducts';
import './shelf.css';
import { sget } from '@/lib/scope';
import { savedBusiness } from '@/lib/business-device';
import SiteTop from '@/app/_components/SiteTop';
import SupportLinks from '@/app/_components/SupportLinks';
import '@/app/_components/checkout.css';
import Mascot from '@/app/_components/Mascot';

const KIND_LABEL: Record<string, string> = { self: '대표 사주', legal: '법인', client: '발주처', partner: '동업 상대', ally: '상대 회사' };
type Saved = { kind: string; name: string; date: string };

function VaultReview({item,reviewed}:{item:VaultItem;reviewed:ReturnType<typeof useReviewedProducts>}) {
  if(!item.unlocked || !reviewed || !enoughReading(item.id) || finishedReview(item.id,vaultTitle(item),reviewed))return null;
  return <Link className="shelf-review" prefetch={false}
    href={'/report/'+encodeURIComponent(item.id)+'#book-review'}
    aria-label={vaultTitle(item)+' 구매 후기 남기기'}>구매 후기 남기기 →</Link>;
}

export default function Vault() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);

  useEffect(() => {
    // 리포트 기록: 이 기기 + 서버(로그인 시) 병합
    const local = listVault();
    setBusiness(!!savedBusiness());
    setItems(local);
    let active = true;
    myReports().then(all => { if (active) { setItems(all); setLoading(false); } });
    // 저장된 대상
    try { const s = sget('nakchal_saved_targets_v1'); if (s) setSaved(JSON.parse(s)); } catch {}
    return ()=>{ active=false; };
  }, []);


  const [tab,setTab]=useState<'paid'|'free'|'saved'>('paid');
  const [page,setPage]=useState(0);
  const paid=items.filter(i=>i.unlocked).map(item=>({item,pos:readPosition(item.id)}))
    .sort((a,b)=>(b.pos?.at??b.item.when)-(a.pos?.at??a.item.when));
  const first=paid[0];
  const reviewed=useReviewedProducts(paid.some(({item})=>enoughReading(item.id)));
  const free=items.filter(i=>!i.unlocked);
  const active=tab==='paid'&&!paid.length?'free':tab;
  const records=active==='paid'?paid.slice(1).map(x=>x.item):free;
  const total=active==='saved'?saved.length:records.length;
  const pages=Math.max(1,Math.ceil(total/4));
  const start=Math.min(page,pages-1)*4;
  const name=vaultTitle;
  return (
    <div className="app home easy-vault">
      <SiteTop />
      <section className="my-shelf" aria-label="내 풀이 책장">
        <div className="shelf-heading"><h1>내 사주 보관함</h1>{!loading && <span>구매한 책 {paid.length}권</span>}</div>
        {first && <Link className="recent-book" href={'/report/'+encodeURIComponent(first.item.id)}>
          <ReportCover item={first.item.cat}/>
          <span><small>{first.pos?('읽던 곳 · '+first.pos.page+' / '+first.pos.total+'쪽'):'결제 완료 · 추가 결제 없음'}</small>
            <strong>{name(first.item)}</strong>
            {first.item.label!==name(first.item)&&<span>{first.item.label}</span>}
            <b>{first.pos?'이어 읽기':'책 열기'} →</b>
          </span>
        </Link>}
        {first && active==='paid' && <VaultReview item={first.item} reviewed={reviewed}/>}
        {!!(items.length||saved.length) && <>
          <div className="shelf-tabs" role="group" aria-label="보기 선택">
            {(['paid','free','saved'] as const).map((t,i)=>t==='paid'&&!paid.length?null:
              <button type="button" key={t} aria-pressed={active===t} onClick={()=>{setTab(t);setPage(0);}}>{['구매한 풀이','무료 풀이','저장 정보'][i]}</button>)}
          </div>
          {active==='saved'?saved.slice(start,start+4).map((s,i)=><div key={i} className="shelf-row"><strong>{s.name}</strong><span>{KIND_LABEL[s.kind]||s.kind} · {s.date}</span></div>):
            records.slice(start,start+4).map(it=><Fragment key={it.id}><Link className="shelf-row" href={'/report/'+encodeURIComponent(it.id)}>
              {it.unlocked&&<ReportCover item={it.cat}/>}<span><strong>{name(it)}</strong>{it.label!==name(it)&&<span>{it.label}</span>}</span>
              <b>{it.unlocked?'다시 읽기':'무료 보기'} ›</b>
            </Link><VaultReview item={it} reviewed={reviewed}/></Fragment>)}
          {!total && <p>{active==='paid'?'위 책을 누르면 추가 결제 없이 열립니다.':active==='free'?'보관된 무료 풀이가 없습니다.':'저장된 정보가 없습니다.'}</p>}
          {pages>1&&<div className="shelf-pager"><button disabled={!start} onClick={()=>setPage(page-1)}>‹ 이전</button>
            <span role="status">{start/4+1} / {pages}</span><button disabled={start/4+1>=pages} onClick={()=>setPage(page+1)}>다음 ›</button></div>}
        </>}
      </section>

      <div className="purchase-notice vault-recovery"><h2>결제한 사주가 안 보이나요?</h2><p>구매자 성함과 휴대폰 번호로 찾을 수 있어요.</p><div className="purchase-actions"><Link href="/find">결제한 사주 다시 찾기 →</Link></div></div>
      {business && <div className="purchase-notice"><h2>대표님 사업운 한 장</h2><div className="purchase-actions"><Link href="/business#saved">저장한 무료 사업운 다시 보기 →</Link></div></div>}
      {loading && items.length === 0 && <TigerLoader label="보관한 풀이를 확인하고 있어요" />}
      {!loading && !business && items.length === 0 && (
        <div className="emptybox">
          <Mascot art="opportunity" width={240} className="center pagepic" decorative />
          <div className="ebtit">이 기기에 보관된 풀이가 없습니다</div>
          <div className="ebtx">이미 결제하셨다면 위의 결제한 사주 다시 찾기를 이용해주세요.<br />처음이라면 무료 풀이부터 시작할 수 있습니다.</div>
          <Link className="ebcta" href="/#card">새로운 무료 풀이 시작하기 <span>→</span></Link>
        </div>
      )}
      <SupportLinks />
      <div className="balnote">결제 내역은 있는데 풀이가 열리지 않으면 <Link href="/contact">문의하기</Link>를 이용해주세요.</div>

    </div>
  );
}
