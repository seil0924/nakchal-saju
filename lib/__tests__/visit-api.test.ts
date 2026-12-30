import {expect,it,vi} from 'vitest';
import {POST} from '@/app/api/visit/route';
import {fingerprint, linkVisitOrder, stepOf} from '../visit-server';
import {VISIT_KIND} from '../visit';
const {insert,remove} = vi.hoisted(()=>({insert:vi.fn(),remove:vi.fn()}));
vi.mock('../supabase/admin',()=>({adminEnabled:()=>true,supabaseAdmin:()=>({from:()=>({insert,delete:remove})})}));
const visit = {visitor:'a'.repeat(32),session:'b'.repeat(32),channel:'naver_cafe',seq:1};
const send = (screen:object, agent='NAVER(inapp; search)') => POST(new Request('https://test.invalid/api/visit',{
  method:'POST',headers:{'user-agent':agent,'sec-fetch-site':'same-origin'},
  body:JSON.stringify({screen,visit,order:'forged',paid:true}),
}));
it('공개 API는 페이지 전용이고 서버만 주문을 연결한다',async()=>{
  const lt = vi.fn().mockResolvedValue({error:null});
  const eq = vi.fn(()=>({lt}));
  remove.mockReturnValue({eq});
  insert.mockImplementation(row=>({select:()=>({single:async()=>({data:row})}),abortSignal:async()=>({})}));
  expect((await send({kind:'order'})).status).toBe(400);
  expect((await (await send({kind:'home'},'Googlebot')).json()).skipped).toBe(true);
  expect(insert).not.toHaveBeenCalled();
  expect((await send({kind:'report',slug:'private'})).status).toBe(200);
  expect(eq).toHaveBeenCalledWith('kind',VISIT_KIND);
  expect(lt).toHaveBeenCalledWith('created_at',expect.any(String));
  const row = insert.mock.calls[0][0];
  expect(row.kind).toBe(VISIT_KIND);
  expect(row.slug).not.toMatch(/private|forged|paid|order|a{32}/);
  await linkVisitOrder('payment-secret',visit);
  const link=insert.mock.calls[1][0];
  expect(link.slug).not.toContain('payment-secret');
  expect(stepOf({...link,created_at:new Date().toISOString()})).toMatchObject({order:fingerprint('payment-secret'),visitor:fingerprint(visit.visitor)});
  insert.mockImplementation(()=>{throw Error('unavailable')});
  expect((await send({kind:'home'})).status).toBe(503);
  await expect(linkVisitOrder('any',visit)).resolves.toBeUndefined();
});

it('기기 범주만 서버에서 정하고 대표 풀이 연결값도 원문으로 저장하지 않는다',async()=>{
  insert.mockImplementation(row=>({select:()=>({single:async()=>({data:row})})}));
  const ua='Mozilla/5.0 (Linux; Android 12; privateModel) Mobile';
  await send({kind:'home',release:'v3',first:true,device:'desktop'},ua);
  const entry=JSON.parse(insert.mock.calls.at(-1)![0].slug);
  expect(entry.screen).toEqual({kind:'home',release:'v3',first:true,device:'mobile'});
  const reading='d'.repeat(32);
  await send({kind:'home',release:'v3',action:'free_result',reading,stage:'running'},ua);
  const slug=insert.mock.calls.at(-1)![0].slug;
  expect(slug).not.toContain(reading);
  expect(slug).not.toContain('privateModel');
  expect(JSON.parse(slug).screen).toMatchObject({reading:fingerprint(reading),stage:'running'});
});
