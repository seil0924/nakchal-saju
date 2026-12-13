import {it,expect,vi,beforeEach} from 'vitest';
const mocks=vi.hoisted(()=>({buyer:vi.fn(),list:vi.fn(),insert:vi.fn()}));
vi.mock('@/lib/buyer',()=>({buyerKeyFromCookie:mocks.buyer}));
vi.mock('@/lib/store',()=>({purchasesOf:mocks.list}));
vi.mock('@/lib/reviews-db',()=>({insertReview:mocks.insert}));
import {POST} from '@/app/api/review/route';
beforeEach(()=>{vi.resetAllMocks();mocks.insert.mockResolvedValue({ok:true});mocks.buyer.mockReturnValue('test');});
async function send(verify=true){
  const body=new URLSearchParams({nickname:'시험',biz:'기타',rating:'4',body:'구매 여부가 올바르게 처리되는지 확인하기 위한 모의 입력입니다.',verifiedBuyer:'true',source:'site_buyer_v1'});
  if(verify) body.set('checkPurchase','yes');
  const res=await POST(new Request('https://example.org/api/review',{method:'POST',body}));
  expect(res.status).toBe(303);
  expect(mocks.insert.mock.calls[0][0]).not.toHaveProperty('source');
  return mocks.insert.mock.calls[0][1];
}
it('직접 보낸 구매 표시는 무시하고 선택 동의가 없으면 조회하지 않는다',async()=>{
  expect(await send(false)).toBe(false);expect(mocks.list).not.toHaveBeenCalled();
});
it('결제 리포트만 구매로 인정한다',async()=>{
  for(const [reportId,item,amount,ok] of [['r1','대표 사주',3900,true],['r1','테스트',0,false],['r1','복채',500,false],[null,'이용권',9900,false]]){
    mocks.list.mockResolvedValue([{reportId,item,amount}]);
    expect(await send()).toBe(ok);mocks.insert.mockClear();
  }
});
it('조회할 수 없으면 일반 후기만 받는다',async()=>{
  mocks.list.mockRejectedValue(new Error('unavailable'));expect(await send()).toBe(false);
});
