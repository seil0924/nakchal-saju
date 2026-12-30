import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {markRefunded} from '../admin-data';

// KCP 취소 이후 관리자가 기록을 맞추는 동작만 확인한다. 외부 DB 및 결제사 호출은 없다.
const db=vi.fn<typeof fetch>();
const paid={payment_id:'pay_example',report_id:'owner',pass_key:null,status:'paid'};
beforeEach(()=>{
  db.mockReset();
  vi.stubGlobal('fetch',db);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://database.invalid');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','test');
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

it.each(['cancelled','pending','failed'])('%s 주문은 환불 처리로 덮어쓰지 않는다',async status=>{
  db.mockResolvedValueOnce(Response.json([{...paid,status}]));
  expect(await markRefunded(paid.payment_id)).toBe(false);
  expect(db).toHaveBeenCalledTimes(1);
});

it.each([0,1])('같은 리포트에 남은 완료 결제가 %i개면 마지막 결제 취소 때만 잠근다',async remaining=>{
  db.mockResolvedValueOnce(Response.json([paid]))
    .mockResolvedValueOnce(new Response(null,{status:204}))
    .mockResolvedValueOnce(new Response(null,{headers:{'content-range':'*/'+remaining}}))
    .mockResolvedValueOnce(new Response(null,{status:204}));
  expect(await markRefunded(paid.payment_id)).toBe(true);
  expect(JSON.parse(String(db.mock.calls[1][1]?.body))).toEqual({status:'cancelled',fail_reason:'refund:admin'});
  const query=new URL(String(db.mock.calls[2][0])).searchParams;
  expect(query.get('report_id')).toBe('eq.owner');
  expect(query.get('status')).toBe('eq.paid');
  expect(db).toHaveBeenCalledTimes(remaining?3:4);
  if(!remaining) {
    expect(String(db.mock.calls[3][0])).toContain('/reports?id=eq.owner');
    expect(JSON.parse(String(db.mock.calls[3][1]?.body))).toEqual({unlock_level:0,unlocked:false});
  }
});
