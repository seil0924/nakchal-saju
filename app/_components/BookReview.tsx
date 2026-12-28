'use client';

import Link from 'next/link';
import {useRef,useState,type FormEvent} from 'react';
import {BODY_MAX,BODY_MIN,NICK_MAX} from '@/lib/reviews';
import './book-review.css';

export default function BookReview({id,owner}:{id:string;owner:boolean}){
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(lock.current)return;
    const body=new FormData(e.currentTarget);
    if(body.has('checkPurchase')){
      body.set('reportId',id);
      if(owner)body.set('showOwner','yes');
    }
    lock.current=true;setBusy(true);setError('');
    try {
      const result=await fetch('/api/review',{method:'POST',headers:{Accept:'application/json'},body});
      const data=await result.json();
      if(result.ok && data.ok)setSent(true);
      else setError(data.message||'접수하지 못했어요. 작성한 내용을 확인해 주세요.');
    }catch{setError('접수 여부를 확인하지 못했어요. 연결을 확인해 주세요.');}
    finally{setBusy(false);lock.current=false;}
  }
  return <details className="bk-feedback no-print">
    <summary>이 풀이, 어떠셨어요? 후기 남기기</summary>
    {sent?<p role="status">후기를 받았습니다. 관리자가 확인한 뒤 공개됩니다.</p>:
      <form onSubmit={submit} action="/api/review" method="post">
        <input hidden name="company" autoComplete="off" tabIndex={-1}/>
        <label>공개할 별명
          <input name="nickname" type="text" autoComplete="off" required maxLength={NICK_MAX} placeholder="실명 대신 별명을 적어 주세요"/>
        </label>
        <fieldset><legend>별점</legend>
          {[1,2,3,4,5].map(n=><label key={n}><input type="radio" required name="rating" value={n}/>{n}점</label>)}
        </fieldset>
        <label>도움이 된 점이나 아쉬웠던 점
          <textarea name="body" minLength={BODY_MIN} maxLength={BODY_MAX} rows={4} required placeholder={BODY_MIN+'자 이상 · 이름과 연락처는 빼 주세요'}/>
        </label>
        <label className="bk-proof"><input type="checkbox" name="checkPurchase" value="yes"/>
          {owner?'대표 사주 구매 확인 표시하기 (선택)':'리포트 구매 확인 표시하기 (선택)'}
        </label>
        <p>별명, 별점, 후기, 작성일은 검토 후 공개돼요. 구매 표시를 선택하면 이 브라우저의 구매 기록을 대조해요. 주문 정보와 생년월일은 후기에 남기지 않아요.</p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy?'접수 중…':'공개 후기 보내기'}</button>
      </form>}
    <Link href="/review">이용 후기 보기 →</Link>
  </details>;
}
