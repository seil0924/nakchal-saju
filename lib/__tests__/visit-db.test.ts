import { randomBytes } from 'node:crypto';
import { it, expect } from 'vitest';
import { POST } from '@/app/api/visit/route';
import { adminEnabled, supabaseAdmin } from '@/lib/supabase/admin';
import { fingerprint, linkVisitOrder } from '@/lib/visit-server';
import { getVisitors } from '@/lib/admin-visitors';
import { VISIT_KIND } from '@/lib/visit';

// 정식 배포 전 별도 실행. 주문이나 결제 원장에 쓰지 않는다.
it.skipIf(process.env.VERIFY_VISIT_FLOW !== '1')('브라우저 방문과 서버 주문 연결값을 운영 DB에서 읽고 검사 행만 정리한다', async () => {
  expect(process.env.VERCEL_ENV).toBe('production');
  expect(adminEnabled()).toBe(true);
  const db = supabaseAdmin();
  const random = () => randomBytes(16).toString('hex');
  const visit = {visitor:random(),session:random(),seq:1,channel:'naver_blog',post:'spot42',via:'naver_blog'};
  const key = {...visit,visitor:fingerprint(visit.visitor),session:fingerprint(visit.session)};
  const screen = {kind:'tool',slug:'visit-check-'+random()};
  const sample = 'check-' + random();
  const next={...visit,seq:2};
  const click={kind:'tool',slug:'myeongdang',action:'top_cta'};
  const slugs = [JSON.stringify({...key,screen}),JSON.stringify({...key,seq:2,screen:click}),JSON.stringify({...key,seq:2,order:fingerprint(sample)})];
  // 이 검사에서 발급한 세 값만 정확히 대조한다.
  const read = async () => Promise.all(slugs.map(slug =>
    db.from('page_views').select('id').eq('kind',VISIT_KIND).eq('slug',slug)));
  expect((await read()).every(q=>!q.error && q.data?.length===0)).toBe(true);
  try {
    const response = await POST(new Request('https://nakchalsaju.com/api/visit',{
      method:'POST',headers:{'user-agent':'VisitIntegrationCheck','sec-fetch-site':'same-origin'},
      body:JSON.stringify({visit,screen}),
    }));
    expect(await response.json()).toEqual({ok:true});
    const action = await POST(new Request('https://nakchalsaju.com/api/visit',{
      method:'POST',headers:{'user-agent':'VisitIntegrationCheck','sec-fetch-site':'same-origin'},
      body:JSON.stringify({visit:next,screen:click}),
    }));
    expect(await action.json()).toEqual({ok:true});
    await linkVisitOrder(sample,next);
    expect((await read()).every(q=>!q.error && q.data?.length===1)).toBe(true);
    const stats = await getVisitors(7);
    expect(stats?.paidReady).toBe(true);
    const probe = stats?.people.filter(p=>p.first.slug===screen.slug);
    expect(probe?.[0]?.sessions[0]?.post).toBe('spot42');
    expect(probe?.[0]?.sessions[0]?.flow[1]).toMatchObject({screen:click});
    expect(probe?.length===1 && probe[0].orders===1 && probe[0].sales.length===0).toBe(true);
  } finally {
    let done = false;
    for (let i=0;i<3 && !done;i++) {
      for (const slug of slugs) await db.from('page_views').delete().eq('kind',VISIT_KIND).eq('slug',slug);
      done = (await read()).every(q=>!q.error && q.data?.length===0);
    }
    expect(done).toBe(true);
  }
},120000);
