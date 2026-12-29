// POST /api/myeongdang/top — 내 사주에 맞는 명당 TOP 3.
// 2위와 3위는 누구에게나 주고, 1위는 '개운 명당 1위 열람권'을 산 손님(과 관리자)에게만 준다.
// 잠긴 응답에는 1위의 이름·지역·사진을 싣지 않는다. 화면에서 가리는 것이 아니라 보내지 않는다.
// 생년월일은 순위를 계산하는 데만 쓰고 저장하지 않는다. 열람권에는 되돌릴 수 없는 표식만 남는다(lib/store top1BirthTag).
import { NextResponse } from 'next/server';
import { chartFromInput } from '@/lib/preview';
import { birthDateError, relatedSolarDate, validBirthTime } from '@/lib/reading-input';
import { kstYmd } from '@/lib/kst';
import { wishes, type Wish } from '@/lib/lucky-guides';
import { balance, elements } from '@/lib/lucky-visit';
import {firstPreview} from '@/lib/lucky-preview';
import { placeStory } from '@/lib/lucky-background';
import { forVisit } from '@/lib/lucky-calendar';
import { topThree, yearSelection, rankReason } from '@/lib/lucky-top';
import { hasTop1Pass, top1BirthTag } from '@/lib/store';
import { buyerKeyFromCookie } from '@/lib/buyer';
import { authEnabled, isAdmin, requireUser } from '@/lib/supabase/server';
import { PRICE_MYEONGDANG_TOP } from '@/lib/constants';

export const dynamic = 'force-dynamic';
const TOP_YEAR = 2027;
const headers = { 'Cache-Control': 'private, no-store' };
const bad = (message: string) => NextResponse.json({ error: 'bad_input', message }, { status: 400, headers });

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return bad('요청을 읽지 못했습니다.'); }
  const birth = String(b?.birth ?? ''), cal = b?.cal === 'lunar' ? 'lunar' : 'solar', leap = b?.leap === true;
  const time = typeof b?.time === 'string' && b.time ? b.time : null;
  const city = typeof b?.city === 'string' ? b.city.slice(0, 40) : undefined;
  const wish = wishes.find(w => w === b?.wish) as Wish | undefined;
  if (!wish) return bad('소원을 하나 골라 주세요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birthDateError(birth, cal, leap) || relatedSolarDate(birth, cal, leap) > kstYmd()) return bad('생년월일을 확인해 주세요.');
  if (time && !validBirthTime(time)) return bad('출생 시각을 확인해 주세요.');
  const chart = chartFromInput(birth, time, cal, leap, time ? city : undefined);
  if (!chart) return bad('생년월일을 확인해 주세요.');

  const reading = balance(chart);
  const [first, ...rest] = topThree(reading, wish);
  try {
    const admin = authEnabled() && await isAdmin();
    const user = admin ? null : await requireUser().catch(() => null);
    const open = admin || await hasTop1Pass(user?.id, buyerKeyFromCookie(), top1BirthTag(birth, cal, leap));
    const {scene,background,onsite,source,terrain}=placeStory(first);
    const {days,selection}=yearSelection(TOP_YEAR,forVisit(reading,first,wish,first.primary));
    return NextResponse.json({
      open, ...(admin && { admin: true }), price: PRICE_MYEONGDANG_TOP, year: TOP_YEAR,
      rest: rest.map(p => ({ name: p.name, primary: p.primary })),
      // 무료 풀이에는 장소명·출처·방문 지점·실제 날짜를 보내지 않는다.
      tease: { element:elements[first.primary].name,kind:elements[first.primary].kind,scene,background,terrain,
        reason:rankReason(first,rest[0]),selection,preview:firstPreview(first.name,wish,first.primary) },
      ...(open && {first:{name:first.name,primary:first.primary,days,onsite,source:source??first.reference?.url}}),
    }, { headers });
  } catch {
    // 권한을 확인하지 못했으면 잠긴 채로 둔다. 다시 결제하게 만들지 않도록 사유를 알린다.
    return NextResponse.json({ error: 'check_failed', message: '구매 기록을 확인하지 못했어요. 다시 결제하지 말고 잠시 후 새로고침해 주세요.' }, { status: 503, headers });
  }
}
