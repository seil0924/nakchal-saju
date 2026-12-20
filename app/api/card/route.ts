import {withTiming} from '@/lib/dated-preview';
import {freeConcerns} from '@/lib/owner-consult';
import {ownerStageOf} from '@/lib/owner-stage';
import { cardPaidPreview } from '@/lib/interpretation-copy';
// POST /api/card — 홈 '대표 카드'(2026-11-30).
// 생년월일 하나로 네 가지를 한 번에 낸다: 닮은 거장, 대표 유형, 오늘의 흐름, 2027년 흐름.
// 예전 홈은 투찰 택일 입력으로 바로 보냈고 이용이 적었다. 실제로 읽히는 건 닮은 CEO와 일간 이야기였다.
// 그래서 첫 화면에서 가입·결제 없이 '나는 어떤 대표인가'부터 보여 준다. 깊은 풀이(원국 전체·시기)는 리포트 몫이다.
import { weekBrief } from '@/lib/weekly-brief';
import { ownerStory } from '@/lib/owner-story';
import { ownerCycle } from '@/lib/owner-cycle';
import { koreaCity } from '@/lib/korea-city';
import { NextResponse } from 'next/server';
import { chartFromBirth, pil } from '@/lib/engine';
import { matchTycoon, tycoonSlug, isKorean } from '@/lib/tycoon';
import { contractBasis, contracts, ownerScenes, moneyBasis, monthScenes, cardScene } from '@/lib/owner-reading';
import { interpretChart } from '@/lib/saju-interpretation';
import { judgeSajang } from '@/lib/sajang';
import { ILGAN } from '@/lib/ilgan';
import { daySignal, weekSignals, bestWeekday, daySignals } from '@/lib/today-ilgan';
import { yearReading, monthNow, SAEUN_YEARS } from '@/lib/saeun-ilgan';
import { kstYmd } from '@/lib/kst';
import { birthDateError, validBirthTime, relatedSolarDate } from '@/lib/reading-input';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { birth, cal, leap, time, gender, city, ownerStage } = await req.json();
    if ((cal != null && cal !== 'solar' && cal !== 'lunar') ||
        (gender && gender !== 'M' && gender !== 'F') || (city && !koreaCity(city))) {
      return NextResponse.json({ error: 'invalid_birth' }, { status: 400 });
    }
    const calendar = cal === 'lunar' ? 'lunar' : 'solar';
    const isLeap = calendar === 'lunar' && leap === true;
    const ymd = kstYmd();
    if (birthDateError(birth, calendar, isLeap) || relatedSolarDate(birth, calendar, isLeap) > ymd ||
        (time != null && time !== '' && !validBirthTime(time))) {
      return NextResponse.json({ error: 'invalid_birth' }, { status: 400 });
    }
    const c = chartFromBirth(birth, time || null, calendar, isLeap, city);
    const il = ILGAN[c.dGan];
    const boss = judgeSajang(c);
    const reading = interpretChart(c);
    const scenes = ownerScenes(reading);
    const primary = cardScene(reading, boss.type.group);
    const tm = matchTycoon(c);
    const today = daySignal(c.dGan, ymd);
    const yr = yearReading(c.dGan, SAEUN_YEARS[SAEUN_YEARS.length - 1]);
    // 입찰하는 대표가 먼저 보는 두 줄(2026-12-01): 앞으로 7일 중 가장 편한 평일, 지금 달과 다음 움직일 달.
    const week=weekSignals(c.dGan,ymd);
    const best = bestWeekday(week);
    const mn = monthNow(c.dGan, ymd);
    // 입찰 마감일까지 넣을 날(2026-12-09). 30일치를 내려 주고 마감일 고르기는 브라우저가 한다(lib/bid-window).
    const days = daySignals(c.dGan, ymd, 30).map(d => ({ ymd: d.ymd, label: d.label, short: d.short, tone: d.tone, weekend: d.weekend, holiday: d.holiday, hours: d.goodHours.length }));
    // 닮은 거장이 외국인이면 국내 창업주 한 명을 같이 보여 준다. 국내 대표에게는 그쪽이 더 와닿는다.
    const kr = isKorean(tm.tycoon) ? null : matchTycoon(c, isKorean);
    const rhythm=ownerCycle({birth,time,cal:calendar,leap:isLeap,gender,city},c,ymd);
    const portrait=ownerStory(c,rhythm);
    return NextResponse.json({
      rhythm,concerns:freeConcerns(c,rhythm,ymd,ownerStageOf(ownerStage)),brief:weekBrief(week),
      // 같은 주제의 무료 발췌만 보낸다. 유료 본문은 결제 승인 후에 제공한다.
      examples: Object.fromEntries(['card-business','card-money','card-contract','card-partner'].map(id=>[id,withTiming(cardPaidPreview(c,id,ownerStageOf(ownerStage)),rhythm,id,ownerStageOf(ownerStage))])),
      portrait:{title:portrait.title,story:portrait.story,bridge:portrait.bridge,month:portrait.month,basis:portrait.basis},
      ilgan: { slug: il.slug, name: il.ko + il.el, hanja: il.hanja, image: il.image },
      pills: pil(c.dGan, c.dZhi), el: c.dayMasterEl,
      contract: {
        question: contracts[primary.group].question, body: contracts[primary.group].body, tip: contractBasis(reading),
      },
      partner: {
        question: primary.partnerQuestion,
        body: primary.partnerAdvice,
        tip: '비용이 늘거나 납기가 바뀔 때 누구의 동의를 받을지 먼저 정해 보세요. 상대방 정보 없이 대표님 한 분의 협업 성향만 읽은 풀이예요.',
      },
      insights: {
        counts: c.dist,
        basis: `${reading.hourKnown ? '시주를 포함한 여덟' : '생시를 뺀 여섯'} 글자에서 나를 뜻하는 일간을 제외하면 ${scenes.map(s => s.group).join('·')}의 비중이 가장 커요${scenes.length > 1 ? ' (동률)' : ''}. 태어난 달의 중심 기운은 ${reading.monthStar}입니다.`,
        pillars: [pil(c.yGan, c.yZhi), pil(c.mGan, c.mZhi), pil(c.dGan, c.dZhi), ...(c.hGan !== null && c.hZhi !== null ? [pil(c.hGan,c.hZhi)] : [])],
        topics: [
          { name: '일하는 방식', question: primary.question, body: primary.reading },
          { name: '금전운', question: primary.money, body: primary.tip, basis: moneyBasis(reading) },
          { name: '사업 기질', question: '일을 맡으면 어떤 순간에 내 기질이 드러날까요?', body: monthScenes[reading.monthStar] },
        ],
      },
      boss: {
        question: scenes.length === 1 ? scenes[0].question : undefined,
        group: boss.type.group, name: boss.type.name, one: boss.type.one, fit: boss.type.fit,
        strong: boss.type.strong[0], watch: boss.type.watch[0],
        passed: boss.passed, verdict: boss.verdict,
        signals: boss.signals.map(s => ({ title: s.title, ok: s.ok })),
        second: boss.second?.name ?? null,
      },
      twin: {
        name: tm.tycoon.name, en: tm.tycoon.en, co: tm.tycoon.co, slug: tycoonSlug(tm.tycoon.name),
        pills: tm.pills, el: tm.el, level: tm.level, count: tm.count, matched: tm.matched, story: tm.story,
      },
      twinKr: kr && kr.count > 0 ? { name: kr.tycoon.name, co: kr.tycoon.co, slug: tycoonSlug(kr.tycoon.name), count: kr.count } : null,
      days,
      today: { label: today.label, ganji: today.ganji, tone: today.tone, star: today.star, line: today.line },
      week: best ? { label: best.label, tone: best.tone, isToday: best.ymd === ymd } : null,
      month: mn ? {
        from: mn.cur.from, to: mn.cur.to, ganji: mn.cur.ganji, tone: mn.cur.tone, head: mn.cur.head,
        nextGo: mn.nextGo ? { from: mn.nextGo.from, head: mn.nextGo.head } : null,
      } : null,
      year: {
        year: yr.year, ganjiKo: yr.ganjiKo, name: yr.name, star: yr.stemStar, head: yr.head,
        go: yr.go.length, hold: yr.hold.length, firstGo: yr.go[0]?.label ?? null,
        start: yr.months[0]?.from ?? null,   // 그해가 시작되는 입춘 날짜. 달력의 1월과 헷갈리지 않게 카드에 적는다
      },
    });
  } catch {
    return NextResponse.json({ error: 'compute_failed' }, { status: 400 });
  }
}
