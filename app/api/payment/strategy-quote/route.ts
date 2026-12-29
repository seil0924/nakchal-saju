import { NextResponse } from 'next/server';
import { checkoutReport } from '@/lib/store';
import { strategyQuote } from '@/lib/strategy-price';
import { requireUser } from '@/lib/supabase/server';

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request) {
  try {
    const {reportId,t,cat,sku,gender}=await req.json();
    const report=typeof reportId==='string'&&reportId?await checkoutReport(reportId):null;
    const uid=(await requireUser())?.id??null;
    if(reportId&&!report)return reply({error:'invalid_report'},403);
    const quote=await strategyQuote(report,uid,t,undefined,{cat,sku,gender});
    if(!quote)return reply({error:'invalid_report'},403);
    if(sku!=='baljuPass'&&report&&report.level>=2)return reply({error:'already_paid'},409);
    return reply(quote);
  }catch{
    return reply({error:'quote_unavailable'},503);
  }
}
