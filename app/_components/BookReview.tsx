'use client';

import Link from 'next/link';
import {useRef,useState,type FormEvent} from 'react';
import {BODY_MAX,BODY_MIN,NICK_MAX} from '@/lib/reviews';
import {recordAction} from '@/lib/visit-client';
import {validId} from '@/lib/visit';
import ReviewQuestions from './ReviewQuestions';
import './book-review.css';

export default function BookReview({id,product,chapters=[],reading,onSent}:{id:string;product:string;chapters?:string[];reading?:string;onSent:()=>void}){
  const [busy,setBusy]=useState(false);
  const opened=useRef(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(lock.current)return;
    const body=new FormData(e.currentTarget);
    if(body.get('checkPurchase')) body.set('reportId',id);
    lock.current=true;setBusy(true);setError('');
    try {
      const result=await fetch('/api/review',{method:'POST',headers:{Accept:'application/json'},body,referrerPolicy:'no-referrer'});
      const data=await result.json();
      if(result.ok && data.ok) {
        if(validId(reading))recordAction('review_done',{reading});
        onSent();
      }
      else setError(data.message||'접수하지 못했어요. 작성한 내용을 확인해 주세요.');
    }catch{setError('접수 여부를 확인하지 못했어요. 연결을 확인해 주세요.');}
    finally{setBusy(false);lock.current=false;}
  }
  return <details id="book-review" className="bk-feedback no-print" onToggle={event=>{
    if(event.currentTarget.open && !opened.current) {
      opened.current=true;
      if(validId(reading))recordAction('review_open',{reading});
    }
  }}>
    <summary>
      <strong>대표님의 사업 고민을 돌아보는 데 도움이 되셨나요?</strong>
      <span>무료 풀이와 비교해 어떤 부분이 가장 인상 깊었는지 다른 대표님들에게도 알려주세요.</span>
      <b>구매 후기 남기기</b> (선택)
    </summary>
      <form onSubmit={submit} action="/api/review" method="post">
        <input hidden name="company" autoComplete="off" tabIndex={-1}/>
        <fieldset><legend>별점</legend>
          {[1,2,3,4,5].map(n=><label key={n}><input type="radio" required name="rating" value={n}/>{n}점</label>)}
        </fieldset>
        <label>도움이 된 점이나 아쉬웠던 점
          <textarea name="body" minLength={BODY_MIN} maxLength={BODY_MAX} rows={4} required placeholder={BODY_MIN+'자 이상 · 실명, 생년월일과 연락처는 빼 주세요'}/>
        </label>
        <label>공개할 별명 (선택)
          <input name="nickname" type="text" autoComplete="off" maxLength={NICK_MAX} placeholder="비워 두면 익명으로 표시돼요"/>
        </label>
        <ReviewQuestions book={product} chapters={chapters}/>
        <p>별명, 별점, 후기, 작성일은 검토 후 공개돼요. 구매 표시를 선택하면 이 브라우저의 구매 기록을 대조해요. 주문 정보와 생년월일은 후기에 남기지 않아요.</p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy?'접수 중…':'공개 후기 보내기'}</button>
      </form>
    <Link href="/review">이용 후기 보기 →</Link>
  </details>;
}
