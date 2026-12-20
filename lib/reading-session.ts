'use client';
import { scopedKey } from './scope';

export function rememberReadingYear(id:string,year?:number) {
  if (!year || !Number.isInteger(year)) return;
  try { sessionStorage.setItem(scopedKey('nk_read_year_'+id),String(year)); } catch {}
}
export function readingYearParam(id:string) {
  try {
    const year = sessionStorage.getItem(scopedKey('nk_read_year_'+id));
    if (year && /^\d{4}$/.test(year)) return '&year='+year;
  } catch {}
  return '';
}

// 확인된 구매의 복귀 표시를 한 번만 쓴다. 저장소 차단 시 주소의 접근키는 남겨야 다시 열 수 있다.
export function receiptPath(url:URL,id:string,storedToken:string|null,paid:boolean) {
  if (url.pathname!=='/report/'+encodeURIComponent(id)) return;
  const params=new URLSearchParams(url.search);
  if (storedToken && params.get('t')===storedToken) params.delete('t');
  if (paid && params.has('paid')) {
    params.delete('paid');
    params.delete('why');
  }
  const query=params.toString();
  return url.pathname+(query?'?'+query:'')+url.hash;
}

export async function readingForYear(id:string,year:number,token:string,level:number){
  const ac=new AbortController();
  const timeout=setTimeout(()=>ac.abort(),20000);
  try {
    const query=new URLSearchParams({id,year:String(year),t:token});
    const response=await fetch('/api/report/get?'+query,{cache:'no-store',signal:ac.signal});
    if (!response.ok) throw new Error('report');
    const next=await response.json();
    if (next?.reportId!==id || next.mine===false && !next.admin || next.selYear!==year ||
        !Array.isArray(next.sections) || !next.sections.length || !(next.level>=level)) throw new Error('year');
    rememberReadingYear(id,year);
    return next;
  } finally { clearTimeout(timeout); }
}
