import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { buyerCanViewReport } from '@/lib/buyer-report-access';
import { getReport, getReportAccess, saveReport, unlockLevel } from '@/lib/store';
import { CAT_INFO,isCatKey } from '@/lib/report-categories';
import { nextFocus,suggestedReadings } from '@/lib/next-reading';
import { ownerStageOf } from '@/lib/owner-stage';
import { birthDateError,relatedSolarDate } from '@/lib/reading-input';
import { kstYmd } from '@/lib/kst';
import { computeReport,type ReportInput } from '@/lib/report';

const headers={'Cache-Control':'private, no-store'};
function fail(status:number) {
  return NextResponse.json({error:status===403?'forbidden':'invalid_request'},{status,headers});
}

// 본문을 다 읽고 명시적으로 요청한 경우에만 새 무료 풀이를 만든다.
// 기존 입력, 휴대폰 번호와 원 리포트의 식별자는 응답과 새 리포트에 복제하지 않는다.
export async function POST(req: Request) {
  return continueReading(req).catch(()=>NextResponse.json({error:'report_unavailable'},{status:503,headers}));
}

async function continueReading(req: Request) {
  if (req.headers.get('sec-fetch-site')==='cross-site' || !req.headers.get('content-type')?.startsWith('application/json')) return fail(403);
  const params=await req.json().catch(()=>null);
  const {id,t,cat,partner,stage}=params??{};
  if (typeof id!=='string'|| !/^[\w-]{1,128}$/.test(id) || !isCatKey(cat) || params?.reuse!==true) return fail(400);
  const user=await requireUser();
  const {owner,token}=await getReportAccess(id);
  // 단순히 주소만 아는 경우(구버전 포함) 다른 상품으로 입력을 옮기지 않는다.
  const own=(!!owner && owner===user?.id) || (!!token && token!==id && token===t);
  if (!own && !await buyerCanViewReport(id)) return fail(403);
  const original=await getReport(id);
  if (!original || !isCatKey(original.cat)) return fail(403);
  if ((await unlockLevel(id)) < (original.cat==='sajeong'?1:2)) return fail(403);
  const allowed=suggestedReadings(original.cat,original.focus?.id);
  if (!allowed.some(choice=>choice===cat)) return fail(400);
  if (cat==='duo' && (params.partnerAgrees!==true || birthDateError(partner) || partner>kstYmd())) return fail(400);
  if (cat==='daepyo' && !ownerStageOf(stage)) return fail(400);
  const {birth,cal='solar',leap=false,time,gender,city}=original;
  if (birthDateError(birth,cal,leap) || relatedSolarDate(birth,cal,leap)>kstYmd()) return fail(400);
  const input:ReportInput={
    birth,cal,leap,time,gender,city:time?city:undefined,cat,continuedFrom:original.cat,
    ...(cat==='duo'?{partner}:{}),
    ...(cat==='daepyo'?{ownerStage:ownerStageOf(stage),focusId:nextFocus(original.cat)}:{}),
  };
  const free=computeReport(input,0);
  input.focus=free.focus;
  const label=CAT_INFO[original.cat].name+'에서 이어 본 풀이';
  const {id:reportId,token:newToken}=await saveReport(input,user?.id,label);
  return NextResponse.json({reportId,token:newToken,label},{headers});
}
