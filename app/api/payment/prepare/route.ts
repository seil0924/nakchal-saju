// POST /api/payment/prepare — 결제 사전등록
// 서버가 금액을 확정합니다. 카테고리 리포트면 카테고리 개별가, 아니면 sku(택일팩/전체).
import { linkVisitOrder } from '@/lib/visit-server';
import { linkPassOrder } from '@/lib/funnel-order';
import { NextResponse } from 'next/server';
import { needsLongCycle } from '@/lib/offers';
import { setCheckoutGender, checkoutReport, createOrder, confirmOrder, paymentBlock, hasBaljuPass, BALJU_PASS_KEY, BALJU_PASS_BUYER_KEY, hasTop1Pass, TOP1_PASS_KEY, TOP1_PASS_BUYER_KEY, top1BirthTag } from '@/lib/store';
import { selection, strategyQuote } from '@/lib/strategy-price';
import { purchaseMatch } from '@/lib/matching-purchase';
import { checkBuyer, buyerKeyFromCookie } from '@/lib/buyer';
import { PRICE_MYEONGDANG_TOP } from '@/lib/constants';
import { isCatKey, CAT_INFO, canSellCat, hasProductInputs } from '@/lib/report-categories';
import { requireUser } from '@/lib/supabase/server';
import { birthDateError } from '@/lib/reading-input';

export async function POST(req: Request) {
 try {
  const { visit, passJourney, reportId, t, sku, bokchae, amount, cat: pickedCat, buyerName, buyerPhone, agree, differentSubject, strategyAmount, gender, birth, cal, leap } = await req.json();
  // 로그인한 손님이면 결제에 회원을 붙인다(비회원 결제는 그대로 된다)
  const uid = (await requireUser().catch(() => null))?.id ?? null;
  // 복채(福債) — 리포트와 무관한 자율 감사·기원 결제. 서버가 금액 범위만 clamp.
  if (bokchae) {
    const amt = Math.max(1000, Math.min(1000000, Math.round(Number(amount) || 0)));
    const order = await createOrder(typeof reportId === 'string' && reportId && !reportId.startsWith('pass:') ? reportId : 'bokchae', amt, 0, uid, '복채');   // level 0: 언락과 무관
    await Promise.all([linkPassOrder(order.paymentId,'bokchae',passJourney), linkVisitOrder(order.paymentId, visit)]);
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: '낙찰사주 복채(福債)', sku: 'bokchae' });
  }
  // 리포트·패스 결제는 성함·휴대폰 번호·개인정보 동의를 받는다(2026-10-23, 로그인 대신). 복채는 위에서 따로.
  // 이 번호로 다른 기기에서 '구매한 리포트 찾기'를 하고, 패스도 이 번호에 붙는다(lib/buyer).
  const bq = checkBuyer(buyerName, buyerPhone, agree === true);
  if (bq.ok === false) return NextResponse.json({ error: bq.error, message: bq.message }, { status: 400 });
  const buyer = { name: bq.name, phone: bq.phone, key: bq.key };
  // 발주처 프리미엄 패스 — 회원이면 계정에, 아니면 구매자(이름+번호)에 붙는다. 로그인을 요구하지 않는다.
  const changed=()=>NextResponse.json({error:'quote_changed',message:'구매 기록이나 금액이 달라져 결제하지 않았어요. 이전과 같은 구매자 정보를 확인하고 주문 화면을 다시 열어 주세요.'},{status:409,headers:{'Cache-Control':'private, no-store'}});
  const passOwned = async () => await hasBaljuPass(uid,buyer.key) || await hasBaljuPass(null,buyerKeyFromCookie());
  if (sku === 'baljuPass') {
    // 이미 산 패스를 또 사지 않게(이 번호로 산 것, 이 브라우저에 심긴 것, 회원 것).
    if (await passOwned()) return NextResponse.json({ error: 'already_paid' }, { status: 409 });
    const passKey = uid ? BALJU_PASS_KEY(uid) : BALJU_PASS_BUYER_KEY(buyer.key);
    const blocked = await paymentBlock({ passKey, buyerKey: buyer.key });
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
    const context=typeof reportId==='string'&&reportId?await checkoutReport(reportId):null;
    if(reportId&&!context)return changed();
    const quote=await strategyQuote(context,uid,t,buyer.key,{sku});
    if(!quote||((quote.credit||strategyAmount!==undefined)&&strategyAmount!==quote.price))return changed();
    const order = await createOrder(passKey,quote.price,1,uid,quote.name,buyer);
    if(!quote.price){
      if((await confirmOrder(order.paymentId,0))?.status!=='paid')throw new Error('unlock_failed');
      return NextResponse.json({amount:0,unlocked:true,sku},{headers:{'Cache-Control':'private, no-store'}});
    }
    await Promise.all([linkPassOrder(order.paymentId,'baljuPass',passJourney), linkVisitOrder(order.paymentId, visit)]);
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: '낙찰사주 발주처 궁합 전체', sku: 'baljuPass' });
  }
  // 개운 명당 1위 열람권. 리포트 없이 사는 이용권이라 발주처 패스와 같은 길로 간다.
  if (sku === 'myeongdangTop') {
    // 열람권은 사주 한 명분이라 어느 생년월일의 것인지 함께 받는다.
    const topCal = cal === 'lunar' ? 'lunar' : 'solar', topLeap = topCal === 'lunar' && leap === true;
    if (typeof birth !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birth) || birthDateError(birth, topCal, topLeap)) return NextResponse.json({ error: 'bad_birth' }, { status: 400 });
    const tag = top1BirthTag(birth, topCal, topLeap);
    if (await hasTop1Pass(uid, buyer.key, tag) || await hasTop1Pass(null, buyerKeyFromCookie(), tag)) return NextResponse.json({ error: 'already_paid' }, { status: 409 });
    const passKey = uid ? TOP1_PASS_KEY(uid, tag) : TOP1_PASS_BUYER_KEY(buyer.key, tag);
    const blocked = await paymentBlock({ passKey, buyerKey: buyer.key });
    if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
    const order = await createOrder(passKey, PRICE_MYEONGDANG_TOP, 1, uid, '개운 명당 1위 열람권', buyer);
    await Promise.all([linkPassOrder(order.paymentId,'myeongdangTop',passJourney), linkVisitOrder(order.paymentId, visit)]);
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: '낙찰사주 개운 명당 1위 열람권', sku: 'myeongdangTop' });
  }
  const report = typeof reportId === 'string' && reportId ? await checkoutReport(reportId) : null;
  if (!report?.input) {
    return NextResponse.json({ error: 'invalid_report' }, { status: 400 });
  }
  if (report.level >= 2) return NextResponse.json({ error: 'already_paid' }, { status: 409 });
  // 상품별 저장본은 원래 상품만, 통합 저장본은 필수 정보가 갖춰진 상품만 선택한다.
  const chosen=selection(report,pickedCat,gender);
  const input=chosen??report.input;
  const fixed = isCatKey(report.input.cat) ? report.input.cat : null;
  const cat = fixed ?? (canSellCat(pickedCat, input) ? pickedCat : null);
  const [blocked, matching] = await Promise.all([
    paymentBlock({ reportId }),
    cat && purchaseMatch(report, cat, uid, t, buyer.key),
  ]);
  // 동일 주문의 미확정 승인이 다른 리포트의 재열람 안내보다 우선한다.
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
  if (!cat) return NextResponse.json({ error: 'category_required' }, { status: 400 });
  // 다른 탭이나 기기에서 패스를 산 뒤 예전에 열어 둔 단건 주문으로 돌아온 경우.
  if (cat==='balju' && await passOwned()) return NextResponse.json({ error: 'already_paid' }, { status:409 });
  const c = CAT_INFO[cat];
  if (!hasProductInputs(cat, input)) {
    if (cat === 'decade') return NextResponse.json({
      error: 'gender_required',
      message: '개인 대운에 필요한 성별을 확인하지 못해 결제하지 않았습니다. 성별을 선택한 뒤 기본 풀이부터 다시 확인해 주세요.',
    }, { status: 400 });
    return NextResponse.json({
      error: 'related_date_invalid',
      message: `이 기록에는 ${c.name}에 필요한 정보가 부족해 결제하지 않았습니다. 입력 내용을 확인하고 다시 풀이해 주세요.`,
    }, { status: 400 });
  }
  const quote=await strategyQuote(report,uid,t,buyer.key,{cat,gender});
  const upgrading=!!quote?.credit && strategyAmount===quote.price && (matching==='possible_purchase'||(quote.price>0 && (cat==='daepyo'||cat==='decade'||cat==='strategy')));
  if(!upgrading && (matching==='matching_purchase'||(matching==='possible_purchase'&&differentSubject!==true))){
    return NextResponse.json({ error:matching },{status:409,headers:{'Cache-Control':'private, no-store'}});
  }
  if(!quote)return NextResponse.json({error:'invalid_report',message:'본인 확인을 위해 내 사주 보관함에서 다시 열어 주세요.'},{status:403});
  if((quote.credit>0||strategyAmount!==undefined)&&strategyAmount!==quote.price)return changed();
  if(needsLongCycle(cat)&&!report.input.gender){
    if(gender!=='M'&&gender!=='F')return NextResponse.json({error:'gender_required',message:'10년 대운 계산에 필요한 성별을 선택해 주세요.'},{status:400});
    if(!await setCheckoutGender(report,gender))return changed();
  }
  const price=quote.price;
  const order = await createOrder(reportId,price,2,uid,quote.name,buyer);
  if(price===0){
    // 0원도 보관함·구매 복원에 같은 거래 기록을 사용한다. 카드 승인 요청은 없다.
    const result=await confirmOrder(order.paymentId,0);
    if (result?.status!=='paid')throw new Error('unlock_failed');
    return NextResponse.json({amount:0,unlocked:true,sku:'full'},{headers:{'Cache-Control':'private, no-store'}});
  }
  await linkVisitOrder(order.paymentId, visit);
  return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: `낙찰사주 ${quote.name}`, sku: 'full', ...(!fixed && { cat }) });
 } catch (e: any) {
  // DB 예외 원문에는 요청 값이 들어갈 수 있다. 알려진 오류 코드 외에는 남기지 않는다.
  const known = ['22P02', '23503', '23505', '23514', '42501', '42703', '42P01', 'PGRST116', 'PGRST200', 'PGRST204'];
  console.error('[payment/prepare]', known.includes(e?.code) ? e.code : 'prepare_failed');
  return NextResponse.json({ error: 'prepare_failed', message: '주문을 확인하지 못해 결제창을 열지 않았습니다. 잠시 후 다시 확인해 주세요.' }, { status: 500 });
 }
}
