'use client';
import type {ConcernPreview} from '@/lib/owner-concern';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {won} from '@/lib/constants';
import './reading-path.css';

// 이동만 한다. 가격과 상품 범위를 본 뒤 주문 버튼을 눌러야 확인창이 열린다.
export function ReadingPath({target,cat,price,onJump}:{target:string;cat:CatKey;price?:number;onJump?:()=>void}){
  const item=CAT_INFO[cat];
  if(cat==='strategy' && price===undefined)return null;
  return <div className="reading-path no-print">
    <span>무료 풀이</span>
    <button type="button" onClick={()=>{
      const dest=document.getElementById(target);
      if(!dest)return;
      onJump?.();
      dest.focus({preventScroll:true});
      dest.scrollIntoView({block:'start',behavior:'instant'});
    }}>{price===0?'추가 결제 없는 열람 안내':won(price??item.price)+' 상세 풀이 안내'} ↓</button>
  </div>;
}

const theme:Record<string,string>={
  정관:'서명',정재:'수금',편재:'새 거래',편관:'책임',식신:'내 역량',
  비견:'역할',겁재:'분배',정인:'도움',편인:'새로운 관점',상관:'첫 제안',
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

const included: Record<ConcernPreview['id'],string>={
  contracts:'새 거래와 재계약에서 달라지는 조건',
  income:'매출에서 내 몫이 줄어드는 지점',
  continue:'계속할 일과 덜어 낼 책임',
  trust:'역할과 수익을 나누는 기준',
  expand:'주문을 더 받아도 되는지 살필 기준',
  relief:'먼저 덜어 낼 부담과 도움을 청할 때',
  start:'내 강점으로 첫 상품을 정하는 법',
};
export function ReadingOffer({reading,starting}:{reading:ConcernPreview;starting?:boolean}){
  const bridge=reading.bridge;
  if(!bridge)return null;
  return <>
    <p className="simple-first">{bridge.order}</p>
    <ReadingDates reading={reading}/>
    <small>표시한 날짜는 각 절기가 시작되는 날이에요.</small>
    <div className="owner-scope">
      <b>한 번 결제하면 전부 읽어요</b>
      <ul>
        <li>{bridge.issue}</li>
        <li>{starting && reading.id==='contracts'?'첫 거래와 다음 주문에서 확인할 조건':included[reading.id]}</li>
        <li>내가 반복하기 쉬운 습관과 대처법</li>
        <li>일곱 고민 전체, 첫 3년의 사업 흐름과 이후 7년의 재물운·사업 대운</li>
        <li>12개월 사업 수첩과 견적 계산기, PDF 저장</li>
      </ul>
    </div>
  </>;
}
