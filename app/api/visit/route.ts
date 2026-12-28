import { NextResponse } from 'next/server';
import { isBotRequest } from '@/lib/bot';
import { adminEnabled } from '@/lib/supabase/admin';
import { parseScreen, parseVisit } from '@/lib/visit';
import { writeVisit } from '@/lib/visit-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const site = req.headers.get('sec-fetch-site');
  if (site !== 'same-origin' || isBotRequest(req.headers.get('user-agent'), site)) {
    return NextResponse.json({ok:true, skipped:true});
  }
  const body = await req.json().catch(() => null);
  const visit = parseVisit(body?.visit);
  const screen = parseScreen(body?.screen);
  if (!visit || !screen) return NextResponse.json({ok:false},{status:400});
  try {
    if (adminEnabled() && await writeVisit(visit, screen)) return NextResponse.json({ok:true});
  } catch { /* 클라이언트에 DB 정보가 노출되지 않도록 한다. */ }
  return NextResponse.json({ok:false},{status:503});
}
