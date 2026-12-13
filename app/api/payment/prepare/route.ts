// POST /api/payment/prepare — 결제 사전등록
// 서버가 금액을 확정합니다. 카테고리 리포트면 카테고리 개별가, 아니면 sku(택일팩/전체).
import { NextResponse } from 'next/server';
import { getReport, createOrder, unlockLevel, reportHasPayment, hasBaljuPass, BALJU_PASS_KEY, BALJU_PASS_BUYER_KEY } from '@/lib/store';
import { checkBuyer, buyerKeyFromCookie } from '@/lib/buyer';
import { PRICE_BALJU_PASS } from '@/lib/constants';
import { isCatKey, CAT_INFO, canSellCat } from '@/lib/report-categories';
import { requireUser } from '@/lib/supabase/server';

export async function POST(req: Request) {
 try {
  const { reportId, sku, bokchae, amount, cat: pickedCat, buyerName, buyerPhone, agree } = await req.json();
  // 로그인한 손님이면 결제에 회원을 붙인다(비회원 결제는 그대로 된다)
  const uid = (await requireUser().catch(() => null))?.id ?? null;
  // 복채(福債) — 리포트와 무관한 자율 감사·기원 결제. 서버가 금액 범위만 clamp.
  if (bokchae) {
    const amt = Math.max(1000, Math.min(1000000, Math.round(Number(amount) || 0)));
    const order = await createOrder(reportId || 'bokchae', amt, 0, uid, '복채');   // level 0: 언락과 무관
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: '낙찰사주 복채(福債)', sku: 'bokchae' });
  }
  // 리포트·패스 결제는 성함·휴대폰 번호·개인정보 동의를 받는다(2026-10-23, 로그인 대신). 복채는 위에서 따로.
  // 이 번호로 다른 기기에서 '구매한 리포트 찾기'를 하고, 패스도 이 번호에 붙는다(lib/buyer).
  const bq = checkBuyer(buyerName, buyerPhone, agree === true);
  if (bq.ok === false) return NextResponse.json({ error: bq.error, message: bq.message }, { status: 400 });
  const buyer = { name: bq.name, phone: bq.phone, key: bq.key };
  // 발주처 프리미엄 패스 — 회원이면 계정에, 아니면 구매자(이름+번호)에 붙는다. 로그인을 요구하지 않는다.
  if (sku === 'baljuPass') {
    const user = await requireUser().catch(() => null);
    // 이미 산 패스를 또 사지 않게(이 번호로 산 것, 이 브라우저에 심긴 것, 회원 것).
    if ((await hasBaljuPass(user?.id, buyer.key)) || (await hasBaljuPass(null, buyerKeyFromCookie()))) return NextResponse.json({ error: 'already_paid' }, { status: 409 });
    const passKey = user?.id ? BALJU_PASS_KEY(user.id) : BALJU_PASS_BUYER_KEY(buyer.key);
    const order = await createOrder(passKey, PRICE_BALJU_PASS, 1, user?.id ?? null, '발주처 프리미엄 패스', buyer);
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: '낙찰사주 발주처 프리미엄 패스', sku: 'baljuPass' });
  }
  const input = await getReport(reportId);
  if (!reportId || !input) {
    return NextResponse.json({ error: 'invalid_report' }, { status: 400 });
  }
  // 이미 다 열린 리포트면 결제창을 열지 않는다(2026-10-23). 첫 손님이 2분 사이 같은 대표 사주를 두 번 결제했다.
  // 모바일 카드 결제 뒤 다른 브라우저로 돌아와 접근 토큰이 없어 잠겨 보였기 때문이다(돌아오는 주소에 t 를 실어 고침).
  // 열림 레벨만 보면, 승인은 났는데 저장이 실패했거나 승인 응답을 못 받은 건에서 다시 결제된다. 결제 기록도 본다.
  if ((await unlockLevel(reportId)) >= 2 || (await reportHasPayment(reportId))) {
    return NextResponse.json({ error: 'already_paid' }, { status: 409 });
  }
  // 카테고리 개별 결제
  if (isCatKey(input.cat)) {
    if ((input.cat==='duo'||input.cat==='strategy') && !input.partner)
      return NextResponse.json({error:'related_date_invalid'}, {status:400});
    const c = CAT_INFO[input.cat];
    const order = await createOrder(reportId, c.price, 2, uid, c.name, buyer);   // 단일 언락(레벨2)
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: `낙찰사주 ${c.name}`, sku: 'full' });
  }
  // 카테고리 없이 들어온 리포트 — 손님이 결제 시점에 고른 상품으로 판다.
  //
  // 예전에는 여기서 그냥 400 을 돌려줬다. 그래서 홈·칼럼에서 온 손님(링크 36곳)은
  // 리포트는 받고도 값을 볼 데가 없었고, 잠긴 섹션을 누르면 폼으로 되돌아가
  // 생년월일을 처음부터 다시 넣어야 했다. 이미 받은 정보를 버리는 셈이었다.
  //
  // 고른 값은 믿지 않는다. needs(발주처 설립일·상대 날짜 등)가 채워졌는지 서버가 확인하고,
  // 금액도 서버가 CAT_INFO 에서 꺼낸다. 클라이언트가 보낸 금액은 쓰지 않는다.
  if (canSellCat(pickedCat, input)) {
    const c = CAT_INFO[pickedCat];
    const order = await createOrder(reportId, c.price, 2, uid, c.name, buyer);
    return NextResponse.json({ paymentId: order.paymentId, amount: order.amount, orderName: `낙찰사주 ${c.name}`, sku: 'full', cat: pickedCat });
  }
  return NextResponse.json({ error: 'category_required' }, { status: 400 });
 } catch (e: any) {
  // 진단: DB/스키마 오류 등 서버 예외 메시지를 표면화(운영 500 원인 파악용)
  console.error('[payment/prepare]', e?.code, e?.message, e);
  return NextResponse.json({ error: 'prepare_failed', code: e?.code ?? null }, { status: 500 });
 }
}
