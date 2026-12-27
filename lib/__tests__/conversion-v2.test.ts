import {describe,it,expect,vi,afterEach} from 'vitest';
import {aggregateFunnel,cleanJourney,encodeEvent,decodeEvent,PRODUCTS,productName,type Journey,type FunnelEvent} from '../funnel';
import {CAT_INFO} from '../report-categories';
import {orderLink,passOrderIndex} from '../funnel-order';
import {reviewFunnel} from '../funnel-review';
import {openKcpPay} from '@/app/_components/kcpPay';
import {startPurchase} from '../purchase-client';
import {trackFunnel} from '../funnel-client';
import {PaymentWindowError} from '../payment-status';

vi.mock('@/app/_components/kcpPay',()=>({KCP_CLIENT_ENABLED:true,openKcpPay:vi.fn()}));
vi.mock('../funnel-client',()=>({trackFunnel:vi.fn()}));
afterEach(()=>{vi.clearAllMocks();vi.unstubAllGlobals();});
const j:Journey={id:'a'.repeat(32),source:'home',cat:'daepyo',ownerStage:'running',edition:2};
const rows=(journey:Journey,...events:FunnelEvent[])=>events.map(event=>({slug:encodeEvent(journey,event),created_at:'2026-12-27T07:00:00Z'}));

describe('상품별 구매 전환',()=>{
  it('전체 카탈로그와 이용권, 복채만 허용한다',()=>{
    expect(PRODUCTS).toEqual([...Object.keys(CAT_INFO),'myeongdangTop','baljuPass','bokchae']);
    for(const cat of PRODUCTS){
      const result=cleanJourney({...j,cat,phone:'010',name:'성함',birth:'1980-01-01'});
      expect(productName(cat)).toBeTruthy();
      expect(result?.cat).toBe(cat);
      expect(JSON.stringify(result)).not.toMatch(/phone|birth|name/);
      expect(decodeEvent(encodeEvent(result!,'checkout_open'))).toEqual({journey:result,event:'checkout_open'});
    }
    for(const cat of ['constructor','prototype','__proto__','paid','bogus',null])expect(cleanJourney({...j,cat})).toBeNull();
  });
  it('홈 결과에서 바로 주문해도 입력 화면으로 돌아가는 이탈로 집계하지 않는다',()=>{
    const data=rows(j,'input_view','entry_result','free_result','preview_view','checkout_open','payment_start','paid_open');
    const stats=aggregateFunnel(data,[j]);
    expect(reviewFunnel(stats,j.cat,true).signals).toEqual([]);
    const old=aggregateFunnel(rows({...j,edition:undefined},'entry_result','free_result'),[]);
    expect(reviewFunnel(old,j.cat,true).signals.map(s=>s.from)).toEqual(['free_result']);
  });
  it('개편 전후 중복 제거, 결제만 있고 무료가 없는 여정은 모수에서 제외',()=>{
    const old={...j,id:'b'.repeat(32),edition:undefined};
    const other={...j,id:'c'.repeat(32)};
    const all=[...rows(j,'free_result','free_result','checkout_open'),...rows(old,'free_result'),...rows(other,'checkout_open')];
    const stats=aggregateFunnel(all,[j,j,other]).find(r=>r.cat===j.cat&&r.source===j.source)!;
    expect(stats.before).toEqual({free:1,checkout:0,paid:0});
    expect(stats.after).toEqual({free:1,checkout:1,paid:1});
  });
  it('이용권 연결은 원장 주문과 같은 경우만 허용하며 공개 이벤트로 파싱되지 않는다',()=>{
    const pass:Journey={source:'tool',cat:'myeongdangTop',id:j.id,edition:2};
    const slug=orderLink('pay_private',pass);
    expect(slug).not.toContain('pay_private');
    expect(decodeEvent(slug)).toBeNull();
    const index=passOrderIndex([...rows(pass,'free_result'),{slug,created_at:''}]);
    expect(index('pay_private')).toEqual(pass);
    expect(index('pay_another')).toBeUndefined();
    expect(aggregateFunnel(rows(pass,'free_result'),[j]).find(r=>r.cat===pass.cat&&r.source==='tool')?.counts.paid).toBe(0);
  });
});
describe('실패 구간 분류와 중복 승인 방지',()=>{
  const ok=(body:object)=>new Response(JSON.stringify(body));
  it('결제창 호출 오류는 승인 미확정과 구분한다',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(ok({paymentId:'p',amount:3900})));
    vi.mocked(openKcpPay).mockRejectedValueOnce(new PaymentWindowError('script'));
    await expect(startPurchase({},j,3900)).rejects.toMatchObject({recover:false});
    expect(trackFunnel).toHaveBeenCalledWith(j,'window_error');
    expect(trackFunnel).not.toHaveBeenCalledWith(j,'payment_pending');
  });
  it('기존 구매와 0원 열람은 카드 승인 실패로 기록하지 않는다',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(ok({error:'already_paid'})).mockResolvedValueOnce(ok({amount:0,unlocked:true})));
    await expect(startPurchase({},j,3900)).rejects.toMatchObject({recover:true});
    expect(trackFunnel).toHaveBeenCalledWith(j,'duplicate');
    await expect(startPurchase({},j,0)).resolves.toBe('confirmed');
    expect(trackFunnel).toHaveBeenCalledWith(j,'covered');
    expect(openKcpPay).not.toHaveBeenCalled();
    expect(trackFunnel).not.toHaveBeenCalledWith(j,'payment_error');
  });
});
