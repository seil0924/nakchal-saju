// POST /api/report/find — 구매한 리포트 다시 찾기(2026-10-23, 로그인 대신).
// 결제 때 넣은 성함과 휴대폰 번호가 둘 다 맞아야 목록이 나온다(번호만으로는 안 된다).
// 같은 곳에서 한 시간에 10번까지 — 그 이상은 남의 번호를 두드려 보는 것이다(창업레이더와 같은 선).
// 찾으면 이 브라우저에 구매자 열쇠를 심어, 패스가 있으면 이 기기에서도 열리게 한다.
import { NextResponse } from 'next/server';
import { purchasesOf, findTooMany, getReportAccess, hasEntitlement, BALJU_PASS_KEY, BALJU_PASS_BUYER_KEY } from '@/lib/store';
import { buyerKey, normName, normPhone, validPhone, ipHash, BUYER_COOKIE, BUYER_COOKIE_OPTS } from '@/lib/buyer';
import { requireUser } from '@/lib/supabase/server';

// 주문 이력이 있어도 회원 계정의 패스는 해당 계정으로 로그인해야 쓸 수 있다.
async function passState(keys: string[], key: string) {
  if (!keys.length) return 'none';
  const guest = BALJU_PASS_BUYER_KEY(key);
  if (keys.includes(guest) && await hasEntitlement(guest)) return 'device';
  const memberKeys = keys.filter(k => !k.startsWith('pass:balju:b:'));
  if (memberKeys.length) {
    const user = await requireUser();
    if (!user || !memberKeys.includes(BALJU_PASS_KEY(user.id))) return 'login';
    if (await hasEntitlement(BALJU_PASS_KEY(user.id))) return 'account';
  }
  return 'review';
}

export async function POST(req: Request) {
  return find(req).catch(() => NextResponse.json({
    error: 'purchases_unavailable',
    message: '지금은 구매 기록을 확인할 수 없습니다. 다시 결제하지 말고 잠시 후 조회해 주세요.',
  }, { status: 503, headers: { 'Cache-Control': 'no-store' } }));
}

async function find(req: Request) {
  let name = '', phone = '';
  try { const b = await req.json(); name = normName(String(b?.name ?? '')); phone = normPhone(String(b?.phone ?? '')); }
  catch { return NextResponse.json({ error: 'bad_request', message: '요청을 읽지 못했습니다.' }, { status: 400 }); }
  if (!name) return NextResponse.json({ error: 'name', message: '결제 때 넣은 성함을 넣어주세요.' }, { status: 400 });
  if (!validPhone(phone)) return NextResponse.json({ error: 'phone', message: '휴대폰 번호를 010-0000-0000 처럼 넣어주세요.' }, { status: 400 });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  if (await findTooMany(ipHash(ip))) return NextResponse.json({ error: 'too_many', message: '잠시 뒤 다시 해 주세요. 한 시간에 10번까지 찾을 수 있습니다.' }, { status: 429 });

  const key = buyerKey(name, phone);
  const list = await purchasesOf(key);
  const unique = [...new Map(list.filter(x => x.reportId).map(x => [x.reportId, x])).values()];
  const reports = await Promise.all(unique.map(async x => {
    const id = x.reportId as string;
    const { token } = await getReportAccess(id);
    return { id, item: x.item, paidAt: x.paidAt, token: token || id };
  }));
  const state = await passState(list.flatMap(x => x.passKey?.startsWith('pass:balju:') ? [x.passKey] : []), key);
  const pass = state === 'account' || state === 'device';
  const passAction = state === 'review' || state === 'login' ? state : undefined;
  // 명당 1위 열람권도 이 성함과 번호에 붙어 있으면 이 기기에서 열리게 한다.
  const mine = list.flatMap(x => x.passKey?.startsWith('pass:top1:b:' + key + ':') ? [x.passKey] : []);
  const top1Count = (await Promise.all([...new Set(mine)].map(k => hasEntitlement(k)))).filter(Boolean).length;
  const top1 = top1Count > 0;
  // 로그인한 채 산 열람권은 계정에 붙어 있다. 못 찾았다고 하면 다시 결제하게 되므로 로그인하라고 알린다.
  const top1Login = !top1 && list.some(x => x.passKey?.startsWith('pass:top1:') && !x.passKey.startsWith('pass:top1:b:'));
  const res = NextResponse.json({ reports, pass, passAction, ...(top1 && { top1, top1Count }), ...(top1Login && { top1Login }) }, { headers: { 'Cache-Control': 'no-store' } });
  if (reports.length || state === 'device' || top1) res.cookies.set(BUYER_COOKIE, key, BUYER_COOKIE_OPTS);
  return res;
}
