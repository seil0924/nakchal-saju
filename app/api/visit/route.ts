import { NextResponse } from 'next/server';
import { isBotRequest } from '@/lib/bot';
import { adminEnabled } from '@/lib/supabase/admin';
import { parseScreen, parseVisit, type Device } from '@/lib/visit';
import { writeVisit } from '@/lib/visit-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// 원문과 모델명은 저장하지 않는다. 분류할 수 없는 요청은 미확인으로 남긴다.
function deviceOf(ua:string):Device | undefined {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'mobile';
  if (/Windows NT|Macintosh|X11|CrOS/i.test(ua)) return 'desktop';
}
export async function POST(req: Request) {
  const site = req.headers.get('sec-fetch-site');
  if (site !== 'same-origin' || isBotRequest(req.headers.get('user-agent'), site)) {
    return NextResponse.json({ok:true, skipped:true});
  }
  const body = await req.json().catch(() => null);
  const visit = parseVisit(body?.visit);
  const screen = parseScreen(body?.screen);
  if (!visit || !screen) return NextResponse.json({ok:false},{status:400});
  if (!screen.action) screen.device = deviceOf(req.headers.get('user-agent') || '');
  try {
    if (adminEnabled() && await writeVisit(visit, screen)) return NextResponse.json({ok:true});
  } catch { /* 클라이언트에 DB 정보가 노출되지 않도록 한다. */ }
  return NextResponse.json({ok:false},{status:503});
}
