import { NextResponse } from 'next/server';
import { checkoutReport } from '@/lib/store';
import { strategyQuote } from '@/lib/strategy-price';
import { requireUser } from '@/lib/supabase/server';

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request) {
  try {
    const {reportId,t}=await req.json();
    const report=typeof reportId==='string'&&reportId?await checkoutReport(reportId):null;
    const uid=(await requireUser())?.id??null;
    const quote=report&&await strategyQuote(report,uid,t);
    if(!quote)return reply({error:'invalid_report'},403);
    if(report.level>=2)return reply({error:'already_paid'},409);
    return reply(quote);
  }catch{
    return reply({error:'quote_unavailable'},503);
  }
}
