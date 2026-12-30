import {beforeEach,expect,it,vi} from 'vitest';
import {fingerprint} from '../visit-server';
import {listings} from '../offer-menu';
import {GET} from '@/app/api/review/status/route';

const db=vi.hoisted(()=>({
  buyer:vi.fn(),purchases:vi.fn(),from:vi.fn().mockReturnThis(),select:vi.fn().mockReturnThis(),
  in:vi.fn(),eq:vi.fn().mockReturnThis(),gte:vi.fn().mockReturnThis(),like:vi.fn().mockReturnThis(),or:vi.fn(),
}));
vi.mock('@/lib/supabase/admin',()=>({adminEnabled:()=>true,supabaseAdmin:()=>db}));
vi.mock('@/lib/buyer',()=>({buyerKeyFromCookie:db.buyer}));
vi.mock('@/lib/store',()=>({purchasesOf:db.purchases}));

const journey={id:'a'.repeat(32),source:'home',cat:'daepyo'};
const step=(action:string,reading:string)=>({
  created_at:'2026-12-01T00:00:00Z',
  slug:JSON.stringify({session:'c'.repeat(32),visitor:'d'.repeat(32),channel:'direct',seq:1,screen:{kind:'report',action,reading}}),
});
beforeEach(()=>{
  vi.clearAllMocks();
  db.buyer.mockReturnValue('cookie');
  db.purchases.mockResolvedValue([
    {reportId:'owned',item:listings.daepyo.name,amount:4900},
    {reportId:'zero',item:listings.solo.name,amount:0},
    {reportId:null,item:'복채',amount:500},
  ]);
  db.in.mockResolvedValue({data:[{id:'owned',journey}]});
});
it('구매 쿠키가 없으면 상태 확인을 위한 조회도 하지 않는다',async()=>{
  db.buyer.mockReturnValue(null);
  const result=await GET();
  expect(await result.json()).toEqual({products:[]});
  expect(db.purchases).not.toHaveBeenCalled();
  expect(db.from).not.toHaveBeenCalled();
});
it('같은 결제 여정의 익명 완료 동작만 대조해 상품 키만 돌려준다',async()=>{
  db.or.mockResolvedValue({data:[step('review_done',fingerprint(journey.id))]});
  const result=await GET();
  expect(db.purchases).toHaveBeenCalledWith('cookie');
  expect(db.in).toHaveBeenCalledWith('id',['owned']);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(await result.json()).toEqual({products:['daepyo']});
});
it('작성 시작이나 다른 풀이의 완료는 무시하며 조회 실패는 구분한다',async()=>{
  db.or.mockResolvedValue({data:[step('review_open',fingerprint(journey.id)),step('review_done','b'.repeat(32))]});
  expect(await (await GET()).json()).toEqual({products:[]});
  db.or.mockResolvedValue({error:{message:'not available'}});
  expect((await GET()).status).toBe(503);
});
