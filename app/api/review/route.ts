// 일반 후기 폼은 303으로 돌아가고, 리포트 안에서는 작성 위치를 그대로 유지한다.
import { NextResponse } from 'next/server';
import {caseAnswers, DIFFERENCE_MIN, DIFFERENCE_MAX, reviewBody, reviewProducts, selectedAnswers, validateReview} from '@/lib/reviews';
import {listings} from '@/lib/offer-menu';
import { purchasesOf } from '@/lib/store';
import { buyerKeyFromCookie } from '@/lib/buyer';
import { insertReview, listPublicReviews } from '@/lib/reviews-db';
import { CAT_INFO } from '@/lib/report-categories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

// 상품 안내용. 주문·쿠키 없이 동의한 답변만 내려준다.
export async function GET(req:Request) {
  const key=new URL(req.url).searchParams.get('product');
  const product=reviewProducts.find(p=>p===key);
  if(!product)return NextResponse.json({review:null},{status:400});
  const {rows:[row]}=await listPublicReviews(1,true,[product]);
  const review=row?.verifiedBuyer && row.product===product && (row.caseAnswers || row.publicAnswers?.length)
    ? {product,verifiedBuyer:true,nickname:row.nickname,rating:row.rating,
      ...(row.caseAnswers?{caseAnswers:row.caseAnswers}:{publicAnswers:row.publicAnswers})} : null;
  return NextResponse.json({review},{headers:{'Cache-Control':'no-store'}});
}

export async function POST(req: Request) {
  const inline=req.headers.get('accept')==='application/json';
  function finish(error='',status=400) {
    if(inline)return NextResponse.json({ok:!error,message:error},{status:error?status:200});
    const q=error?'err='+encodeURIComponent(error):'sent=1';
    return NextResponse.redirect(new URL('/review?'+q,req.url),303);
  }
  try {
    const f = await req.formData();
    if (String(f.get('company') || '').trim()) return inline?finish('후기 내용을 다시 확인해 주세요.'):finish();

    const v = validateReview({
      nickname: String(f.get('nickname')??'').trim() || '익명', biz: f.get('biz'),
      rating: f.get('rating'), body: f.get('body'),
    });
    if (!v.ok || !v.value) return finish(v.reason);

    // 검증 여부와 상품별 게시 동의를 구분한다. 폼이 보낸 상품명이나 배지는 신뢰하지 않는다.
    const proof=f.get('checkPurchase');
    const product=reviewProducts.find(key=>proof==='publish:'+key);
    const publishCase=f.get('publishCase')==='yes';
    const publishAnswers=f.get('publishAnswers')==='yes';
    if(publishAnswers && (publishCase || !product || !selectedAnswers(f).length))
      return finish('선택 답변을 구매 안내에 공개하려면 상품명 공개를 고르고 질문에 한 가지 이상 답해 주세요.');
    const answers=publishCase ? caseAnswers(f.get('readChapter'),f.get('freeDifference')) : undefined;
    if(publishCase && (!inline || !product || !f.get('reportId')))
      return finish('구매한 책에서 상품명 공개를 선택해 주세요.');
    if(publishCase && !answers)
      return finish(`직접 읽은 장을 고르고 무료와 달랐던 점을 ${DIFFERENCE_MIN}~${DIFFERENCE_MAX}자로 적어 주세요. 생년월일, 연락처와 링크는 빼 주세요.`);
    let verified=false, owner=false;
    if(proof==='yes'||product){
      const id=inline?String(f.get('reportId')||''):'';
      try {
        const key=buyerKeyFromCookie();
        if(key){
          const paid=(await purchasesOf(key)).filter(p=>!!p.reportId && p.amount>0 && p.item!=='복채');
          const match=paid.find(p=>(!inline||p.reportId===id) && (!product||p.item===listings[product].name));
          verified=!!match;
          // 구버전 폼의 대표 사주 표시 동의는 상품 구매 화면 노출까지 허용하지 않는다.
          owner=!product && inline && f.get('showOwner')==='yes' && (match?.item===CAT_INFO.daepyo.name||match?.item==='대표 사주');
        }
      } catch { /* 일반 후기 폼은 미확인 후기로 접수한다. */ }
      if((inline||product) && !verified) return finish('이 브라우저에서 선택한 상품의 결제를 확인할 수 없어요. 구매 기록을 찾거나 일반 이용 후기를 선택해 주세요.',409);
    }
    // 주문·리포트 식별자와 구매자 정보는 후기에 저장하지 않는다.
    const { ok } = await insertReview({...v.value,body:reviewBody(v.value.body,f)},verified,owner,product,answers,publishAnswers);
    return ok?finish():finish('지금은 접수가 안 됩니다. 잠시 후 다시 시도해 주세요.',503);
  } catch {
    return finish('접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.',500);
  }
}
