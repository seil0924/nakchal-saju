'use client';
import { tokParam } from '@/lib/rtok';
import './book.css';

// 앱 내 브라우저도 파일 응답 자체를 받게 한다. 토큰은 다운로드 주소에 붙이지 않는다.
export default function ReportDownload({id,year,asOf,paid=true,inline=false,token,gender,onRequest}:{asOf?:string;onRequest?:()=>void;gender?:string;id:string;year?:number;paid?:boolean;inline?:boolean;token?:string}) {
  return <form className="book-download no-print" method="post" action="/api/report/pdf" target={inline?'_blank':undefined}
    onSubmit={e=>{
      onRequest?.();
      const field=e.currentTarget.elements.namedItem('t') as HTMLInputElement;
      field.value=tokParam(id,token || (location.pathname.startsWith('/report/') ? new URLSearchParams(location.search).get('t') : null));
    }}>
    <input type="hidden" name="id" value={id}/>
    <input type="hidden" name="t" />
    <input type="hidden" name="gender" value={gender ?? ''}/>
    <input type="hidden" name="asOf" value={asOf ?? ''}/>
    <input type="hidden" name="year" value={year ?? ''}/>
    <input type="hidden" name="mode" value={inline?'inline':'attachment'}/>
    <input type="hidden" name="edition" value={paid?'paid':'free'}/>
    <button type="submit" className={inline?'bk-inline':'bk-download'}>
      {!inline && <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>}
      {inline?'PDF 새 창에서 열기':paid?'PDF 다운로드':'무료 풀이 PDF 다운로드'}
    </button>
  </form>;
}
