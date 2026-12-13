// /api/charts — 저장된 사주/대상 (계정별). 비회원은 브라우저에서만 저장하고 서버 목록을 공유하지 않는다.
import { NextResponse } from 'next/server';
import { saveChart, listCharts } from '@/lib/store';
import { requireUser } from '@/lib/supabase/server';

export async function GET() {
  const user = await requireUser();
  const charts = user?.id ? await listCharts(user.id) : [];
  return NextResponse.json({ charts }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body?.kind || !body?.birth_date) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  await saveChart(user.id, {
    kind: body.kind, name: body.name, birth_date: body.birth_date,
    birth_time: body.birth_time ?? null, calendar: body.calendar ?? 'solar', is_leap: !!body.is_leap,
  });
  return NextResponse.json({ ok: true });
}
