'use client';
import { useState } from 'react';
import { tokParam } from '@/lib/rtok';
import { kstYmd } from '@/lib/kst';
import './book.css';

// PDF 는 이 기기에서 만든다 (lib/report-pdf.ts 머리말). 서버는 권한을 확인하고 내용만 준다.
// pdfkit·한글 글꼴은 이 단추를 누를 때만 받는다. 토큰은 주소에 붙이지 않는다.
// 카카오톡 같은 앱 내 브라우저는 파일 저장을 막는 곳이 많아 외부 브라우저로 여는 길을 같이 둔다.
const IN_APP = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|BAND\//i;

const FAIL: Record<number, string> = {
  402: '결제한 사주에서만 PDF를 받을 수 있어요.',
  403: '구매한 사주를 확인하지 못했어요. 보관함에서 다시 열어 주세요.',
  404: '사주를 찾지 못했어요. 보관함에서 다시 열어 주세요.',
};

export default function ReportDownload({id,year,paid=true,inline=false,token,gender}:{gender?:string;id:string;year?:number;paid?:boolean;inline?:boolean;token?:string}) {
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState('');
  const inApp=typeof navigator!=='undefined' && IN_APP.test(navigator.userAgent);
  const kakao=typeof navigator!=='undefined' && /KAKAOTALK/i.test(navigator.userAgent);

  async function save(){
    if(busy)return;
    setBusy(true);setNote('PDF를 만들고 있어요. 잠시만 기다려 주세요.');
    // 새 창은 누른 순간에 열어야 팝업 차단에 안 걸린다
    const win=inline?window.open('about:blank','_blank'):null;
    try{
      const t=tokParam(id,token || (location.pathname.startsWith('/report/') ? new URLSearchParams(location.search).get('t') : null));
      const body=new URLSearchParams({id,t,gender:gender ?? '',year:year ? String(year) : '',edition:paid?'paid':'free'});
      const res=await fetch('/api/report/pdf-data',{method:'POST',body});
      if(!res.ok){win?.close();setNote(FAIL[res.status] ?? '파일을 만들지 못했어요. 잠시 후 다시 시도해 주세요.');return;}
      const [data,{default:PDFDocument},{reportPdf},font,tiger]=await Promise.all([
        res.json(),
        import('pdfkit/js/pdfkit.standalone'),
        import('@/lib/report-pdf'),
        fetch('/fonts/report-kr.ttf').then(r=>{if(!r.ok)throw new Error('font');return r.arrayBuffer();}),
        fetch('/brand/pwa-192.png').then(r=>{if(!r.ok)throw new Error('logo');return r.arrayBuffer();}),
      ]);
      const bytes=await reportPdf(data,{PDFDocument,font,tiger});
      const url=URL.createObjectURL(new Blob([bytes as BlobPart],{type:'application/pdf'}));
      if(win){win.location.href=url;}
      else{
        const a=document.createElement('a');
        a.href=url;a.download='낙찰사주-'+kstYmd()+'.pdf';
        document.body.appendChild(a);a.click();a.remove();
      }
      setTimeout(()=>URL.revokeObjectURL(url),60_000);
      setNote(inApp?'저장이 안 되면 외부 브라우저에서 열어 다시 눌러 주세요.':'');
    }catch{
      win?.close();
      setNote('파일을 만들지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
    }finally{
      setBusy(false);
    }
  }

  return <div className="book-download no-print">
    <button type="button" className={inline?'bk-inline':'bk-download'} onClick={save} disabled={busy} aria-busy={busy}>
      {!inline && <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>}
      {busy?'PDF 만드는 중…':inline?'PDF 새 창에서 열기':paid?'PDF 다운로드':'무료 풀이 PDF 다운로드'}
    </button>
    {kakao && !inline && <a className="bk-inline" href={'kakaotalk://web/openExternal?url='+encodeURIComponent(typeof location!=='undefined'?location.href:'')}>외부 브라우저로 열기</a>}
    {note && <p role="status" aria-live="polite">{note}</p>}
  </div>;
}
