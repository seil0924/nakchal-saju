import { randomUUID } from 'node:crypto';
import { it, expect } from 'vitest';
import { POST } from '@/app/api/track/route';
import { adminEnabled, supabaseAdmin } from '@/lib/supabase/admin';
import { getViewStats } from '@/lib/admin-views';

// 운영 환경에서 명시적으로 실행할 때만 쓰기. 응답 본문·다른 방문 기록·인증 정보는 출력하지 않는다.
it.skipIf(process.env.VERIFY_PRODUCTION_VIEWS !== '1')('조회 API → DB → 관리자 집계 → 검사 행 삭제', async () => {
  expect(process.env.VERCEL_ENV).toBe('production');
  expect(adminEnabled()).toBe(true);
  const db = supabaseAdmin();
  const kind = 'tool';
  const slug = 'view-check-' + randomUUID();
  const src = 'direct';
  const read = () => db.from('page_views').select('kind,slug,src,created_at').eq('kind', kind).eq('slug', slug);
  const before = await read();
  expect(!before.error && before.data?.length === 0).toBe(true);
  try {
    const res = await POST(new Request('https://nakchalsaju.com/api/track', {
      method: 'POST', headers: { 'user-agent': 'PageViewIntegrationCheck', 'sec-fetch-site': 'same-origin' },
      body: JSON.stringify({ kind, slug, src }),
    }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const saved = await read();
    expect(!saved.error && saved.data?.length === 1).toBe(true);
    const row = saved.data![0];
    expect(row.kind === kind && row.slug === slug && row.src === src && !!Date.parse(row.created_at)).toBe(true);
    const stats = await getViewStats();
    expect(stats.ready && stats.srcReady).toBe(true);
    const hit = stats.pages.find(p => p.kind === kind && p.slug === slug);
    expect(hit?.total === 1 && hit.count === 1 && hit.bySrc[src] === 1).toBe(true);
    expect(stats.days.reduce((n, d) => n + d.total, 0)).toBe(stats.kinds.reduce((n, k) => n + k.d7, 0));
  } finally {
    // 재시도도 이번 검사에서만 사용하는 UUID 한 건으로 제한한다.
    let cleaned = false;
    for (let i = 0; i < 3 && !cleaned; i++) {
      await db.from('page_views').delete().eq('kind', kind).eq('slug', slug);
      const after = await read();
      cleaned = !after.error && after.data?.length === 0;
    }
    expect(cleaned).toBe(true);
  }
}, 120_000);
