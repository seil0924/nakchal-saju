// PDF 에 담을 사주 내용을 내준다. PDF 는 브라우저가 만든다 (lib/report-pdf.ts 머리말).
// 권한 확인은 서버에서 그대로 한다: 다른 사이트 요청, 소유권 없는 요청, 미결제 요청은 내용을 주지 않는다.
import { NextResponse } from 'next/server';
import { reportDocument } from '@/lib/report-document';

const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};

export async function POST(req:Request){
  if(req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403,headers});
  const form=await req.formData().catch(()=>null);
  const id=form?.get('id'), t=form?.get('t');
  if(!form || typeof id!=='string' || !id || id.length>128 || typeof t!=='string')return new Response(null,{status:400,headers});
  try {
    const result=await reportDocument(id,t,Number(form.get('year'))||undefined,form.get('edition')==='free'?'free':'paid',form.get('gender'));
    if(result.status!==200)return new Response(null,{status:result.status,headers});
    return NextResponse.json(result.data,{headers});
  }catch{
    return new Response(null,{status:500,headers});
  }
}
