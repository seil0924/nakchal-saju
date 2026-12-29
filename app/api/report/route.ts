// POST /api/report — 명식 입력 → 무료 리포트 + reportId 발급
// 유료 섹션 텍스트/정밀값은 여기서 응답하지 않습니다(게이팅).
import {concernOf} from '@/lib/owner-concern';
import {topicFocus} from '@/lib/owner-topics';
import {ownerStageOf, stageNames} from '@/lib/owner-stage';
import { cleanJourney } from '@/lib/funnel';
import { BID_CHECK, entryQuestion } from '@/lib/reading-focus';
import { NextResponse } from 'next/server';
import { computeReport, type ReportInput } from '@/lib/report';
import { saveReport, hasBaljuPass } from '@/lib/store';
import { adminBypass } from '@/lib/entitle';
import { buyerKeyFromCookie } from '@/lib/buyer';
import { requireUser } from '@/lib/supabase/server';
import { parseCands, isPurpose } from '@/lib/bigyo-input';
import { koreaCity } from '@/lib/korea-city';
import { kstYmd } from '@/lib/kst';
import { relatedSolarDate, birthDateError, relatedDateError, validBirthTime } from '@/lib/reading-input';

export async function POST(req: Request) {
  const input = (await req.json()) as ReportInput;
  if (!input?.birth) return NextResponse.json({ error: 'birth_required' }, { status: 400 });
  delete input.continuedFrom;
  input.catalogVersion=2;
  input.catalogDate=kstYmd();
  if(input.cat==='strategy' && input.solo===true) {
    delete input.partner; delete input.partnerName; delete input.ally; delete input.allyName;
  } else delete input.solo;
  // 성함 필수(2026-10-22). 화면에서 막지만 서버도 같은 선을 지킨다.
  input.name = String(input.name ?? '').trim().slice(0, 12);
  if (!input.name) return NextResponse.json({ error: 'name_required' }, { status: 400 });
  if ((input.cal && !['solar', 'lunar'].includes(input.cal)) || birthDateError(input.birth, input.cal || 'solar', !!input.leap)) {
    return NextResponse.json({ error: 'birth_invalid' }, { status: 400 });
  }
  if (relatedSolarDate(input.birth, input.cal, !!input.leap) > kstYmd() ||
      (input.city && !koreaCity(input.city)) || (input.gender && !['M', 'F'].includes(input.gender))) {
    return NextResponse.json({ error: 'birth_invalid' }, { status: 400 });
  }
  if (!input.time) delete input.city;
  if (input.time != null && !validBirthTime(input.time)) return NextResponse.json({ error: 'time_invalid' }, { status: 400 });
  for (const key of ['legal', 'client', 'partner', 'ally'] as const) {
    if (input[key] && relatedDateError(input[key])) return NextResponse.json({ error: 'related_date_invalid', field: key }, { status: 400 });
  }
  if ((input.cat==='duo'||(input.cat==='strategy'&&!input.solo)) && (!input.partner || input.partner>kstYmd())) {
    return NextResponse.json({error:'related_date_invalid',field:'partner'}, {status:400});
  }
  // 후보 날짜는 손님이 친 값이다. 원장에 남기기 전에 날짜 꼴·개수를 다듬는다.
  if (input.cands !== undefined) input.cands = parseCands(input.cands);
  if (input.purpose !== undefined && !isPurpose(input.purpose)) delete input.purpose;
  delete input.focus;
  if(input.cat==='decade' && input.gender!=='M' && input.gender!=='F')
    return NextResponse.json({error:'gender_required'}, {status:400});
  const concern=input.cat==='daepyo'?concernOf(input.concern):undefined;
  if (concern) input.focusId=topicFocus(concern.topic);
  else delete input.concern;
  if(input.cat==='daepyo' && ownerStageOf(input.ownerStage)) {
    if(!input.focusId || input.focusId==='preview') input.focusId='card-business';
  } else delete input.ownerStage;
  if (!entryQuestion(input.focusId, input.cat)) {
    if (input.cat === 'sajeong' && input.focusId !== 'preview') input.focusId = BID_CHECK.id;
    else input.focusId = input.cat === 'daepyo' || input.cat === 'sajeong' ? 'preview' : undefined;
  }
  input.journey = cleanJourney({...input.journey,ownerStage:input.ownerStage});
  if (input.journey?.cat !== input.cat) input.journey = null;
  const user = await requireUser();                        // 데모면 null
  // 관리자는 무료 리포트 단계에서부터 잠금 없이 본다 — 매번 결제를 태우고 점검할 수는 없다.
  const admin = await adminBypass();
  const bpass = admin || (!!input.client && await hasBaljuPass(user?.id, buyerKeyFromCookie()).catch(()=>null));
  if (bpass === null) return NextResponse.json({ error: 'pass_unavailable' }, { status: 503 });
  if (admin) input.journey = null;
  const free = computeReport(input, admin ? 2 : false, undefined, bpass);
  input.focus = free.focus;
  const label = `${input.name ? input.name + ' 대표님' : '대표님'} · ${input.ownerStage?stageNames[input.ownerStage]+' · ':''}${free.hero.label}${input.legalName ? ' · ' + input.legalName : ''}`;
  const { id: reportId, token } = await saveReport(input, user?.id, label); // 원장 보관(+소유자+라벨+접근토큰)
  // level 을 같이 내려보낸다. 안 보내면 화면이 0 으로 계산해서,
  // 관리자에게 만들어 준 본문은 다 그려지는데 배지만 자물쇠로 뜬다(표시가 서로 어긋남).
  return NextResponse.json({ reportId, token, label, admin, level: admin ? 2 : 0, ...free });
}
