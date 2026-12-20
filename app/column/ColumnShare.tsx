'use client';

import { useState } from 'react';
import { sendInvite } from '@/lib/invitation';

export default function ColumnShare({title,slug}:{title:string;slug:string}) {
  const [feedback,setFeedback]=useState('');
  const [manual,setManual]=useState('');
  async function share(){
    const url=new URL('/column/'+slug,window.location.origin).href;
    const result=await sendInvite({url, title, text:title+' · 낙찰사주'});
    setManual(result==='manual'?url:'');
    setFeedback(result==='message'?'제목과 링크를 복사했어요. 문자나 카카오톡에 붙여넣으세요.':'');
  }
  return <div className="col-share">
    <button type="button" onClick={share}>
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5 15.4 6.5M8.6 13.5l6.8 4"/>
      </svg>
      이 글 공유하기
    </button>
    <span role="status">{feedback}</span>
    {manual&&<label>아래 주소를 복사하세요<input readOnly value={manual} onFocus={e=>e.target.select()}/></label>}
  </div>;
}
