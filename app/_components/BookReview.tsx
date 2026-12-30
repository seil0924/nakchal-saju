'use client';

import Link from 'next/link';
import {useRef,useState,type FormEvent} from 'react';
import {BODY_MAX,BODY_MIN,NICK_MAX,DIFFERENCE_MIN,DIFFERENCE_MAX,publicChapter} from '@/lib/reviews';
import ReviewQuestions from './ReviewQuestions';
import './book-review.css';

export default function BookReview({id,product,chapters=[]}:{id:string;product:string;chapters?:string[]}){
  const [named,setNamed]=useState(false);
  const [publishCase,setPublishCase]=useState(false);
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(lock.current)return;
    const body=new FormData(e.currentTarget);
    if(body.get('checkPurchase')) body.set('reportId',id);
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
        <ReviewQuestions book={product} onProductChange={selected=>{setNamed(selected);setPublishCase(false);}}>
          {named && chapters.some(Boolean) && <>
            <label className="bk-publish-case">
              <input type="checkbox" name="publishCase" value="yes" checked={publishCase} onChange={e=>setPublishCase(e.target.checked)}/>
              <span>{product} 구매 안내에 별명, 별점, 직접 읽은 장과 무료 풀이와의 차이를 함께 공개하는 데 동의합니다. (선택)</span>
            </label>
            {publishCase && <>
              <label>직접 읽어 본 장을 골라 주세요.
                <select required name="readChapter" defaultValue="">
                  <option value="">읽은 장 선택</option>
                  {chapters.map((title,i)=>title && <option key={i} value={publicChapter(i,title)}>{i+1}장 · {title}</option>)}
                </select>
              </label>
              <p>장 번호와 공통 목차명만 공개해요. 개인별 제목은 공개하지 않아요.</p>
              <label>그 장에서 무료 풀이와 달랐던 점은 무엇인가요?
                <textarea name="freeDifference" rows={3} minLength={DIFFERENCE_MIN} maxLength={DIFFERENCE_MAX} required placeholder="아쉬운 점도 좋아요. 이름과 연락처는 빼 주세요."/>
              </label>
              <p>{DIFFERENCE_MIN}~{DIFFERENCE_MAX}자로 적어 주세요. 두 답변은 공개 후기에도 함께 실려요.</p>
            </>}
          </>}
        </ReviewQuestions>
        <p>별명, 별점, 후기, 작성일은 검토 후 공개돼요. 구매 표시를 선택하면 이 브라우저의 구매 기록을 대조해요. 주문 정보와 생년월일은 후기에 남기지 않아요.</p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy?'접수 중…':'공개 후기 보내기'}</button>
      </form>}
    <Link href="/review">이용 후기 보기 →</Link>
  </details>;
}
