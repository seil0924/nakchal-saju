import 'server-only';
import { createHash } from 'node:crypto';
import { adminEnabled, supabaseAdmin } from './supabase/admin';
import { LIFE, parseScreen, parseVisit, validId, VISIT_KIND, type Screen, type Visit } from './visit';

export type Step = Visit & { at: string } & ({ screen: Screen } | { order: string });
export const fingerprint = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32);

// 생년월일, 연락처, 주문번호, 원본 브라우저 키는 분석 기록에 남기지 않는다.
function payload(v: Visit, event: {screen: Screen} | {order: string}) {
  return JSON.stringify({ ...v, visitor: fingerprint(v.visitor), session: fingerprint(v.session), ...event });
}
export function stepOf(row: {slug: string | null; created_at: string}): Step | null {
  try {
    const raw = JSON.parse(row.slug || '');
    const v = parseVisit(raw);
    if (!v || !Number.isFinite(Date.parse(row.created_at))) return null;
    const common = {...v, at:row.created_at};
    if (validId(raw.order)) return {...common, order:raw.order};
    const screen = parseScreen(raw.screen);
    return screen ? {...common, screen} : null;
  } catch { return null; }
}

let nextCleanup = 0;
export async function writeVisit(v: Visit, screen: Screen) {
  const db = supabaseAdmin();
  const slug = payload(v, {screen:screen.reading ? {...screen,reading:fingerprint(screen.reading)} : screen});
  const {data, error} = await db.from('page_views').insert({kind:VISIT_KIND, slug}).select('slug').single();
  if (error || data?.slug !== slug) return false;
  const now = Date.now();
  if (now >= nextCleanup) {
    nextCleanup = now + 86400000;
    try {
      // 경로 분석 전용 행에만 적용한다. 원래 조회수와 결제 원장은 건드리지 않는다.
      const result = await db.from('page_views').delete().eq('kind', VISIT_KIND)
        .lt('created_at',new Date(now - LIFE).toISOString());
      if (result.error) nextCleanup = now + 60000;
    } catch { nextCleanup = now + 60000; }
  }
  return true;
}

// 주문을 만든 서버에서만 연결한다. 결제 성공 여부는 조회 시 결제 원장으로 판단한다.
export async function linkVisitOrder(paymentId: string, raw: unknown) {
  try {
    const v = parseVisit(raw);
    if (!v || !adminEnabled()) return;
    const slug = payload(v, {order:fingerprint(paymentId)});
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 750);
    try {
      const {error} = await supabaseAdmin().from('page_views').insert({kind:VISIT_KIND,slug}).abortSignal(controller.signal);
      if (error) console.warn('visit order link unavailable');
    } finally { clearTimeout(timer); }
  } catch { /* 분석 실패로 구매를 중단하지 않는다. */ }
}
