import { NextResponse } from 'next/server';
import { reportDocument } from '@/lib/report-document';

export async function GET(req:Request) {
  const params=new URL(req.url).searchParams;
  const id=params.get('id');
  if(!id) return NextResponse.json({error:'id_required'},{status:400});
  const result=await reportDocument(id,params.get('t'),Number(params.get('year'))||undefined);
  if(result.status!==200) return NextResponse.json({error:result.status===503?'report_unavailable':'not_found'},
    {status:result.status,headers:{'Cache-Control':'private, no-store'}});
  return NextResponse.json(result.data,{headers:{'Cache-Control':'private, no-store'}});
}

// 결제 때 생략한 성별로 대운을 다시 계산한다. 구매한 원본과 DB는 그대로 둔다.
export async function POST(req:Request) {
  const headers={'Cache-Control':'private, no-store'};
  if(req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403,headers});
  const form=await req.formData().catch(()=>null);
  const id=form?.get('id'),t=form?.get('t'),gender=form?.get('gender');
  if(typeof id!=='string'||!id||id.length>128||typeof t!=='string'||(gender!=='M'&&gender!=='F'))
    return new Response(null,{status:400,headers});
  const result=await reportDocument(id,t,Number(form.get('year'))||undefined,'paid',gender,form.get('asOf'));
  if(result.status!==200)return new Response(null,{status:result.status,headers});
  const {book,rhythm,sections,consultation,included}=result.data;
  if(!book||!rhythm)return new Response(null,{status:400,headers});
  return NextResponse.json({book,rhythm,sections,consultation,included},{headers});
}
