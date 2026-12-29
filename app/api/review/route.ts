// 일반 후기 폼은 303으로 돌아가고, 리포트 안에서는 작성 위치를 그대로 유지한다.
import { NextResponse } from 'next/server';
import { validateReview } from '@/lib/reviews';
import { purchasesOf } from '@/lib/store';
import { buyerKeyFromCookie } from '@/lib/buyer';
import { insertReview } from '@/lib/reviews-db';
import { CAT_INFO } from '@/lib/report-categories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const inline=req.headers.get('accept')==='application/json';
  function finish(error='',status=400) {
    if(inline)return NextResponse.json({ok:!error,message:error},{status:error?status:200});
    const q=error?'err='+encodeURIComponent(error):'sent=1';
    return NextResponse.redirect(new URL('/review?'+q,req.url),303);
  }
  try {
    const f = await req.formData();
    if (String(f.get('company') || '').trim()) return finish();

    const v = validateReview({
      nickname: f.get('nickname'), biz: f.get('biz'),
      rating: f.get('rating'), body: f.get('body'),
    });
    if (!v.ok || !v.value) return finish(v.reason);

    // 일반 후기의 동의는 구매 여부까지만. 책 안에서는 동의한 경우에만 해당 책과 대조한다.
    let verified=false, owner=false;
    if(f.get('checkPurchase')==='yes'){
      const id=inline?String(f.get('reportId')||''):'';
      try {
        const key=buyerKeyFromCookie();
        if(key){
          const paid=(await purchasesOf(key)).filter(p=>!!p.reportId && p.amount>0 && p.item!=='복채');
          const match=inline?paid.find(p=>p.reportId===id):paid[0];
          verified=!!match;
          owner=inline && f.get('showOwner')==='yes' && (match?.item===CAT_INFO.daepyo.name||match?.item==='대표 사주');
        }
      } catch { /* 일반 후기 폼은 미확인 후기로 접수한다. */ }
      if(inline && !verified) return finish('이 브라우저에서 이 책의 결제를 확인할 수 없어요. 구매 표시를 해제하면 일반 후기로 남길 수 있습니다.',409);
    }
    // 주문·리포트 식별자와 구매자 정보는 후기에 저장하지 않는다.
    const { ok } = await insertReview(v.value,verified,owner);
    return ok?finish():finish('지금은 접수가 안 됩니다. 잠시 후 다시 시도해 주세요.',503);
  } catch {
    return finish('접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.',500);
  }
}
