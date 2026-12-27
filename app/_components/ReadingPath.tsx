'use client';
import type {ConcernPreview} from '@/lib/owner-concern';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {won} from '@/lib/constants';
import './reading-path.css';

// 이동만 한다. 가격과 상품 범위를 본 뒤 주문 버튼을 눌러야 확인창이 열린다.
export function ReadingPath({target,cat,price}:{target:string;cat:CatKey;price?:number}){
  const item=CAT_INFO[cat];
  if(cat==='strategy' && price===undefined)return null;
  return <div className="reading-path no-print">
    <span>무료 풀이</span>
    <button type="button" onClick={()=>{
      const dest=document.getElementById(target);
      if(!dest)return;
      dest.focus({preventScroll:true});
      dest.scrollIntoView({block:'start',behavior:'instant'});
    }}>{price===0?'추가 결제 없는 열람 안내':won(price??item.price)+' 상세 풀이 안내'} ↓</button>
  </div>;
}

const theme:Record<string,string>={
  정관:'서명',정재:'수금',편재:'새 거래',편관:'책임',식신:'내 역량',
  비견:'역할',겁재:'분배',정인:'도움',상관:'첫 제안',
};
export function ReadingDates({reading}:{reading:ConcernPreview}){
  if(!reading.dates?.length)return null;
  return <div className="reading-dates" aria-label="상세 풀이에서 비교하는 두 절기">
    {reading.dates.map(m=>{
      const [y,month,d]=m.from.split('-').map(Number);
      const label=reading.id==='start'&&m.star==='정인'?'준비':reading.id==='continue'&&m.star==='식신'?'내 페이스':theme[m.star];
      return <div key={m.from}>
        <b>{label} · {m.star}</b>
        <time dateTime={m.from}>{y}년 {month}월 {d}일</time>
        <span>{m.term}부터</span>
      </div>;
    })}
  </div>;
}
