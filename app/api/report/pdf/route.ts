import { reportDocument } from '@/lib/report-document';
import { reportPdf } from '@/lib/report-pdf';
import { kstYmd } from '@/lib/kst';
import { CAT_INFO, catUI, isCatKey } from '@/lib/report-categories';

export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
function unavailable(status:number){
  const message=status===503?'일시적으로 구매 기록을 확인할 수 없습니다. 다시 결제하지 말고 잠시 후 보관함에서 열어 주세요.':
    status===500?'파일을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.':'구매한 사주를 확인하지 못했습니다. 보관함에서 다시 열어 주세요.';
  return new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>낙찰사주 PDF</title><main style="margin:12vh auto;padding:24px;max-width:480px;font:18px/1.8 sans-serif;color:#172940"><h1>PDF 저장 안내</h1><p>${message}</p><a href="/vault">내 사주 보관함</a>　<a href="/find">결제한 사주 찾기</a></main></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}

export async function POST(req:Request){
  if(req.headers.get('sec-fetch-site')==='cross-site')return unavailable(403);
  const form=await req.formData().catch(()=>null);
  const id=form?.get('id'), t=form?.get('t');
  if(!form || typeof id!=='string' || !id || id.length>128 || typeof t!=='string')return unavailable(400);
  try {
    const result=await reportDocument(id,t,Number(form.get('year'))||undefined,form.get('edition')==='free'?'free':'paid',form.get('gender'),form.get('asOf'));
    if(result.status!==200)return unavailable(result.status);
    const bytes=await reportPdf(result.data);
    const mode=form.get('mode')==='inline'?'inline':'attachment';
    // 파일 목록에서 기본 풀이와 다른 구매 건을 구분한다. 성함·생일·열람키는 넣지 않는다.
    const cat=isCatKey(result.data.cat)?result.data.cat:undefined;
    const product=cat?(result.data.productLabel??CAT_INFO[cat].name).replace(/[^가-힣0-9]/g,''):'사주';
    const paid=form.get('edition')!=='free';
    const selected=cat && catUI(cat).yearBar ? '-'+result.data.selYear : '';
    const day=result.data.asOf || kstYmd();
    const file='낙찰사주-'+product+selected+(paid?'-상세-':'-기본-')+day+'.pdf';
    const ascii='nakchalsaju-'+(cat??'report')+selected+(paid?'-paid-':'-free-')+day+'.pdf';
    return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':'application/pdf',
      'Content-Length':String(bytes.length),
      'Content-Disposition':mode+'; filename="'+ascii+'"; filename*=UTF-8\'\''+encodeURIComponent(file)}});
  }catch{
    return unavailable(500);
  }
}
