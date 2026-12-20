import { founderCases } from '@/lib/founder-cases';
import { founderTeaser } from '@/lib/founder-chapter';
import {ownerCycle} from '@/lib/owner-cycle';
import {withTiming} from '@/lib/dated-preview';
// POST /api/twin — 생년월일만으로 '나와 닮은 세계적 CEO' 매칭 (바이럴 입구)
// 개인 심층값(원국·사정률·궁합)은 주지 않고 '유형 + 닮은 CEO + 명리 근거'만 반환해 갈증을 만든다.
//
// target 을 주면 그 거장 한 명과의 비교(여섯 부호 겹침/다름, 거장 전체 중 순위)를 같이 준다.
// 거장 상세 페이지(/ceo/<이름>)가 검색으로 들어온 사람을 그 자리에서 견주게 하려고 붙였다(2026-10-21).
import { interpretChart } from '@/lib/saju-interpretation';
import {ownerStageOf} from '@/lib/owner-stage';
import { ceoRoleIntro, ceoRoleChapter, cardPaidPreview } from '@/lib/interpretation-copy';
import { NextResponse } from 'next/server';
import { chartFromBirth, pil } from '@/lib/engine';
import { koreaCity } from '@/lib/korea-city';
import { kstYmd } from '@/lib/kst';
import { birthDateError, validBirthTime, relatedSolarDate } from '@/lib/reading-input';
import { shortlist, threePillars, TYPE_NAME, TYPE_DESC, TYPE_GOOD, TYPE_RISK, TYPE_WAY, TYPE_MYEONG, TYPE_USER, TYPE_BIZ, TYPE_HOPE } from '@/lib/tycoon';

export async function POST(req: Request) {
  try {
    const { birth, time, cal = 'solar', leap = false, target, city, gender, ownerStage } = await req.json();
    const stage=ownerStageOf(ownerStage);
    if ((cal !== 'solar' && cal !== 'lunar') || typeof leap !== 'boolean' || (cal === 'solar' && leap) ||
        birthDateError(birth, cal, leap) || relatedSolarDate(birth, cal, leap) > kstYmd() ||
        (time != null && time !== '' && !validBirthTime(time)) || (gender && gender!=='M' && gender!=='F') || (city && !koreaCity(city))) {
      return NextResponse.json({ error: 'invalid_birth' }, { status: 400 });
    }
    const c = chartFromBirth(birth, time || null, cal, leap, city);
    const rhythm=ownerCycle({birth,time,cal,leap,gender,city},c,kstYmd());
    const me = c.dayMasterEl;
    const interpretation = interpretChart(c);
    const picks = shortlist(c, typeof target === 'string' && target.length <= 40 ? target : undefined);
    const tm = picks.all[0];
    const vs = picks.challenge;
    return NextResponse.json({
      picks,
      type: TYPE_NAME[me], typeDesc: TYPE_DESC[me],
      good: TYPE_GOOD[me], risk: TYPE_RISK[me], way: TYPE_WAY[me],
      myeong: TYPE_MYEONG[me], user: TYPE_USER[me], biz: TYPE_BIZ[me], hope: TYPE_HOPE[me],
      me,
      leadership: {
        comparison: founderTeaser(c, tm),
        careers: Object.fromEntries([...picks.all,...picks.korea,...picks.global,...(vs ? [vs] : [])]
          .map(p => [p.slug, founderCases[p.tycoon.en].career])),
        label: interpretation.label,
        themes: interpretation.themes.map(({ label, strength }) => ({ label, strength })),
        mixed: interpretation.leaders.length > 1,
        delegation: ceoRoleIntro(interpretation,stage),
        // Only the same excerpts available before purchase on /reading.
        examples: {
          'ceo-role': withTiming(ceoRoleChapter(c,stage).preview,rhythm,'ceo-role',stage),
          ...Object.fromEntries(['card-business','card-money','card-contract'].map(id=>[id,withTiming(cardPaidPreview(c,id,stage),rhythm,id,stage)])),
        },
      },
      myPills: pil(c.dGan, c.dZhi),           // 내 일주(맛보기): 전체 원국은 리포트에서
      myDist: threePillars(c).dist,
      level: tm.level, count: tm.count, matched: tm.matched,
      tycoon: tm.tycoon, tyPills: tm.pills, tyEl: tm.el,
      tyDist: tm.tyDist, story: tm.story,      // 인물 삼주 오행 분포 + 성장 서사
      profile: tm.profile,                     // 상징·분야·연대·전성기 규모·연혁
      vs,                                      // target 과의 비교(없으면 null)
    });
  } catch {
    return NextResponse.json({ error: 'compute_failed' }, { status: 400 });
  }
}
