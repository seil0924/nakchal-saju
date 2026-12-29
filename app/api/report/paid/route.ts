// GET /api/report/paid?id=<reportId> — 유료 전체 리포트
// ★결제 검증 + (인증 시)소유권 확인된 경우에만 200. 아니면 402/403.
// 유료 텍스트는 여기서 처음 생성됩니다.
import { NextResponse } from 'next/server';
import { paidInput } from '@/lib/offers';
import { computeReport } from '@/lib/report';
import { getReport, getReportAccess } from '@/lib/store';
import { entitlement, adminBypass } from '@/lib/entitle';
import { canViewPaid } from '@/lib/report-access';
import { buyerCanViewReport } from '@/lib/buyer-report-access';
import { requireUser, authEnabled } from '@/lib/supabase/server';

export async function GET(req: Request) {
  return readPaid(req).catch(() => NextResponse.json({ error: 'report_unavailable' },
    { status: 503, headers: { 'Cache-Control': 'private, no-store' } }));
}

async function readPaid(req: Request) {
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id_required' }, { status: 400 });

  // 소유권/토큰 확인 — reportId(UUID)만 알아도 남의 리포트를 못 열게.
  // 소유자(user_id 일치) 또는 접근토큰(?t=) 일치만 허용. token=null(마이그레이션 전)은 기존 동작 폴백(안전).
  const t = new URL(req.url).searchParams.get('t');
  const user = authEnabled() ? await requireUser() : null;
  const admin = await adminBypass();
  if (authEnabled()) {
    const { owner, token } = await getReportAccess(id);
    // 관리자는 남의 리포트도 연다 — 문의에 답하려면 봐야 한다.
    if (!canViewPaid({ auth: true, userId: user?.id ?? null, owner, token, t, reportId: id }) && !admin && !await buyerCanViewReport(id)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { level, bpass } = await entitlement(id, user?.id);
  if (level < 1 && !bpass) {
    return NextResponse.json({ error: 'payment_required' }, { status: 402 });
  }
  const input = await getReport(id);
  if (!input) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  // 발주처 패스는 발주처 또는 발주처가 포함된 구형 통합 보고서에만 적용한다.
  if (level < 1 && !(input.client && (input.cat==='balju' || !input.cat))) {
    return NextResponse.json({ error: 'payment_required' }, { status: 402 });
  }
  const year = Number(new URL(req.url).searchParams.get('year')) || undefined;
  const full = computeReport(level>=2?paidInput(input):input, level, year, bpass); // 결제된 레벨 + 패스만큼 공개
  return NextResponse.json({ ...full, level, admin }, { headers: { 'Cache-Control': 'private, no-store' } });
}
