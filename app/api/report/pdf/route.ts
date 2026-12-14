import { reportDocument } from '@/lib/report-document';
import { reportPdf } from '@/lib/report-pdf';
import { kstYmd } from '@/lib/kst';

export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
function unavailable(status:number){
  const message=status===500?'파일을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.':'구매한 사주를 확인하지 못했습니다. 보관함에서 다시 열어 주세요.';
  return new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>낙찰사주 PDF</title><main style="margin:12vh auto;padding:24px;max-width:480px;font:18px/1.8 sans-serif;color:#172940"><h1>PDF 저장 안내</h1><p>${message}</p><a href="/vault">내 사주 보관함</a>　<a href="/find">결제한 사주 찾기</a></main></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}

export async function POST(req:Request){
  if(req.headers.get('sec-fetch-site')==='cross-site')return unavailable(403);
  const form=await req.formData().catch(()=>null);
  const id=form?.get('id'), t=form?.get('t');
  if(!form || typeof id!=='string' || !id || id.length>128 || typeof t!=='string')return unavailable(400);
  try {
    const result=await reportDocument(id,t,Number(form.get('year'))||undefined,form.get('edition')==='free'?'free':'paid',form.get('gender'));
    if(result.status!==200)return unavailable(result.status);
    const bytes=await reportPdf(result.data);
    const mode=form.get('mode')==='inline'?'inline':'attachment';
    return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':'application/pdf',
      'Content-Length':String(bytes.length),
      'Content-Disposition':mode+'; filename="nakchalsaju-'+kstYmd()+'.pdf"; filename*=UTF-8\'\''+encodeURIComponent('낙찰사주-'+kstYmd()+'.pdf')}});
  }catch{
    return unavailable(500);
  }
}
