// GET /api/reports/mine — 내 보관함 리포트 목록 (로그인 시 계정별, 데모는 이 서버 세션)
import { NextResponse } from 'next/server';
import { listReports } from '@/lib/store';
import { requireUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';   // 사람마다 답이 다르다: 캐시 금지

export async function GET() {
  const user = await requireUser();
  const list = user?.id ? await listReports(user.id) : [];
  return NextResponse.json({ reports: list }, {headers:{'Cache-Control':'private, no-store'}});
}
