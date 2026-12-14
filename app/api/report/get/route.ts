import { NextResponse } from 'next/server';
import { reportDocument } from '@/lib/report-document';

export async function GET(req:Request) {
  const params=new URL(req.url).searchParams;
  const id=params.get('id');
  if(!id) return NextResponse.json({error:'id_required'},{status:400});
  const result=await reportDocument(id,params.get('t'),Number(params.get('year'))||undefined);
  if(result.status!==200) return NextResponse.json({error:'not_found'},{status:result.status});
  return NextResponse.json(result.data,{headers:{'Cache-Control':'private, no-store'}});
}
