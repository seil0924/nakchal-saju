import {dateDepth} from './date-depth';
import {relationshipDepth} from './relationship-depth';
import {dirOf,DIR8} from './taek-map';
import {ownerConsult,includedConsults} from './owner-consult';
import {concernOf, concernQuestion, type OwnerConcern, type Consultation} from './owner-concern';
import {decadeReading} from './decade-reading';
import {newYearReading} from './newyear-reading';
import {GAN_KO, ZHI_KO} from './siksin';
import { appointmentLine, purposes, type Appointment } from './contract-calendar';
import {nextExcerpt} from './next-excerpt';
import { contractPairs, calendarDays } from './business-window';
import type {NextTip} from './next-reading';
import {withTiming} from '@/lib/dated-preview';
// lib/report.ts — 명식 입력 → 섹션 리포트 (서버 전용)
import 'server-only';
import {reportInvite} from './invite-server';
import type {Invitation} from './invitation';
import {ownerBook,type OwnerBook} from './owner-book';
import { ownerStory, storyCards, storyBlock } from './owner-story';
import { BID_CHECK, CEO_ROLE_FOCUS, entryQuestion, type Focus } from './reading-focus';
import { bidCheckReading } from './bid-check';
import { cleanJourney, type Journey } from './funnel';
import { decisionMonths, type DecisionMonths } from './decision-months';
import { quoteExample, type QuoteExample } from './quote-example';
import { ownerCycle, type OwnerCycle } from './owner-cycle';
import { chartFromBirth, compute, todayPillar, sajuYearOf, sajeong, wonguk, seunOf, type Chart, type Pillar, type Seun } from './engine';
import { buildTiered, reportHeroFor, taekilPaidPreview, type Section, type Hero } from './report-copy';
import { growthChapter, cardPaidPreview, ceoRoleChapter, representativePaidPreview } from './interpretation-copy';
import type { PaidPreview } from './paid-preview';
import { businessPlan } from './business-plans';
import { isDeep, catMks, isCatKey } from './report-categories';
import { CALENDAR_KEYS, calendarOffer, needsLongCycle, offerFor, yearOffer } from './offers';
import { taekSection, type JariInput } from './taek-report';
import { weakElOf } from './taek-house';
import { kstYmd, dateFromYmd } from './kst';
import { bigyoFreeHtml, bigyoPaidHtml, bigyoTeaser, bigyoTitle, rankCands } from './bigyo';
import { parseCands, isPurpose, BIGYO_LABEL } from './bigyo-input';

import {ownerStageOf, stageQuestion, stageTitle, type OwnerStage} from './owner-stage';

export type ReportInput = {
  catalogVersion?:2;
  catalogDate?:string;  // 서버가 저장한 한국 날짜. 열두 절기월의 시작점을 고정한다.
  solo?:boolean;
  continuedFrom?:import('./report-categories').CatKey;
  ownerStage?:OwnerStage;
  focusId?: string;
  concern?: OwnerConcern;
  focus?: Focus | null; // 서버가 생성한 질문. 최초 생성 API는 클라이언트 값을 버린다.
  journey?: Journey | null;
  name?: string;
  birth: string;                 // YYYY-MM-DD
  time?: string | null;          // HH:MM (모르면 null → 삼주)
  cal?: 'solar' | 'lunar';
  leap?: boolean;
  gender?: 'M' | 'F';
  city?: string;
  client?: string | null;        // 발주처 설립일
  clientCore?: boolean;          // 목록의 핵심 발주처 표시. 상세 권한은 한 곳 구매 또는 패스로 확인
  legal?: string | null;         // 법인 설립일
  partner?: string | null;       // 동업 상대 생년월일
  ally?: string | null;          // 협정 상대 회사 설립일
  clientName?: string; legalName?: string; partnerName?: string; allyName?: string; // 대상 이름
  situation?: string;            // 상황 칩 요약 (예: "관급 공사 · 저가경쟁 심함")
  worry?: string;
  cat?: string;                  // 카테고리(daepyo·sajeong·balju·gunghap·daeun·ijeon): 섹션 필터
  // 자리 사주. /jari 에서 이미 잰 방위각·거리만 넘어온다 — 좌표는 받지도 남기지도 않는다.
  jari?: JariInput;
  // 후보 날짜 비교. /taekil 에서 대표님이 고른 날짜와 무엇을 하려는 날인지(lib/bigyo-input).
  cands?: string[];
  purpose?: string;
};

function dateChart(v?: string | null): Chart | null {
  if (!v) return null;
  const [y, m, d] = v.split('-').map(Number);
  return compute(y, m, d, null);
}

export type ReportResult = {
  asOf:string;
  catalogVersion?:2;
  productLabel?:string;
  solo?:boolean;
  hasGender?:boolean;
  appointments?:Appointment[];
  calendarQuestion?:string;
  invite?:Invitation; nextTip?:NextTip;
  book?: OwnerBook;
  consultation?: Consultation;
  included?: Consultation['others'];
  rhythm?: OwnerCycle;
  quote?: QuoteExample;
  months?: DecisionMonths;
  focus: Focus | null;
  journey: Journey | null;
  title: string;
  dayMaster: number;
  wonguk: Pillar[];              // 사주팔자 원국 (무료 · 만세력 신뢰)
  gauge: { dir: string; band: [string, string]; pos: number; precise?: string };
  hero: Hero;
  sections: Section[];
  purchasePreview: PaidPreview | null;
  meta: { chapters: number; items: number }; // 분량 앵커: 전체 리포트 장·항목 수
  selYear: number;              // 이 리포트가 기준으로 삼은 해 (세운)
  seun: { hanja: string; rel: string; tilt: number }; // 대표 본인의 그해 세운
};

// 첫 세 해는 대표 사주의 실행 과제를 해당 연도의 재물운에 합쳐 한 번에 읽는다.
function combineEarlyYears(book:OwnerBook,sections:Section[]){
  const index=book.chapters.findIndex(ch=>ch.years?.length);
  const chapter=book.chapters[index];
  const years=chapter?.years;
  const pages=['財今','財一','財二'].map(mk=>sections.find(ch=>ch.mk===mk));
  if(years?.length!==pages.length || pages.some(page=>!page?.html))return;
  years.forEach((year,i)=>{
    const page=pages[i]!;
    page.html+=storyBlock(year.title.split(' · ').slice(1).join(' · ') || year.title,
      ...(i===0?chapter.paragraphs:[]),...year.body);
  });
  book.chapters.splice(index,1);
}

// level: 0 무료 · 1 택일팩(정밀값+택일) · 2 전체. (boolean 하위호환: true→2, false→0)
// year: 세운 기준 연도(대표·회사·궁합을 그 해 것으로) — 없으면 올해
export function computeReport(input: ReportInput, unlockedFlag: boolean | number, year?: number, baljuPremium: boolean = false, viewDay?:unknown): ReportResult {
  const level = typeof unlockedFlag === 'number' ? unlockedFlag : (unlockedFlag ? 2 : 0);
  const v2=input.catalogVersion===2;
  const full=v2 && level>=2;
  const solo=v2 && input.cat==='strategy' && input.solo===true;
  const datesTogether=full && calendarOffer(input.cat);
  const ownerTogether=full && needsLongCycle(input.cat);
  const pairTogether=full && (input.cat==='duo' || (input.cat==='strategy' && !solo));
  const yearTogether=full && (yearOffer(input.cat) || input.cat==='strategy');
  const c = chartFromBirth(input.birth, input.time ?? null, input.cal ?? 'solar', input.leap ?? false, input.city);
  // 오늘은 한국 날짜로 잡는다. 서버(UTC)의 new Date() 로 잡으면 한국 새벽 0~9시에 전날 일진이 나온다.
  // 자정을 지나 저장한 파일도 어제부터 읽던 화면과 같은 날짜로 계산한다.
  // 임의 날짜를 조회하지 않도록 한국의 오늘과 어제만 받아들인다.
  const clock=new Date();
  const current=kstYmd(clock);
  const now=typeof viewDay==='string' && viewDay===kstYmd(new Date(clock.getTime()-86400000))?viewDay:current;
  const [ky, km, kd] = now.split('-').map(Number);
  // 연도를 고르지 않았으면 입춘 기준 '사주의 올해' (1월 초~입춘 전은 아직 지난해다).
  const requestedYear = (year && year >= 1900 && year <= 2100) ? Math.floor(year) : sajuYearOf(ky, km, kd);
  const selYear=input.cat==='daeun' && input.legal && /^\d{4}-/.test(input.legal)
    ? Math.max(requestedYear,Number(input.legal.slice(0,4))) : requestedYear;
  const seunSelf: Seun = seunOf(c, selYear);
  const today = todayPillar(ky, km, kd);
  const s = sajeong(c, today);

  const wtxt = (input.worry || '').trim();
  const sit = (input.situation || '').trim();
  const flow = s.tilt > 0
    ? '오늘은 기운이 위로 뻗는 날이라 <b>나설 만한 흐름</b>'
    : '오늘은 기운이 눌리는 날이라 <b>서두르기보다 관망이 유리한 흐름</b>';
  // 상황 칩 + 고민 텍스트를 결과에 반영 (input→output 가시화)
  let worry = '';
  if (sit && wtxt) worry = `「상황 반영」 <b>${sit}</b> 상황에서 「${wtxt.slice(0, 60)}」 · ${flow}입니다.`;
  else if (sit)   worry = `「상황 반영」 이번 건은 <b>${sit}</b>: 그런 판에서 ${flow}입니다.`;
  else if (wtxt)  worry = `「고민 반영」 말씀하신 「${wtxt.slice(0, 60)}」 · ${flow}입니다.`;

  const cli = dateChart(input.client), legal = dateChart(input.legal),
        partner = solo?null:dateChart(input.partner), ally = solo?null:dateChart(input.ally);

  const names = { client: input.clientName, legal: input.legalName, partner: input.partnerName, ally: input.allyName };
  const daeunMeta = input.legal ? { foundYear: parseInt(input.legal.slice(0, 4), 10), curYear: selYear } : undefined;
  const nowYMD = { y: ky, m: km, d: kd };
  // 카테고리 섹션 필터 (해당 카테고리 섹션만 노출)
  // 확대된 본문은 유료 권한을 확인한 요청에만 적용한다. 공유본에는 원래 선택한 미리보기만 남는다.
  const mks = datesTogether ? CALENDAR_KEYS.flatMap(cat=>catMks(cat)??[])
    : ownerTogether || pairTogether ? [...(ownerTogether?catMks('daepyo')??[]:[]),...(pairTogether?['同點','同']:[])]
    : catMks(input.cat);
  const filt = (arr: Section[]) => mks ? arr.filter(x => mks.includes(x.mk)) : arr;
  const cc = !!input.clientCore;
  // 발주처 사주(cat=balju)를 구매한 리포트는 그 발주처의 상세(거래 사례·공식 질의·주의점·세운)를 연다(2026-10-23).
  // 예전엔 상세가 '프리미엄 패스'(로그인 필요)로만 열려서, 990원을 내고 발주처 사주를 사도 더 열리는 게 없었다.
  const premium = baljuPremium || (input.cat === 'balju' && level >= 2);
  const sections = filt(buildTiered(c, today, s, worry, cli, legal, partner, ally, names, daeunMeta, nowYMD, level, selYear, seunSelf, cc, premium));

  // 자리 사주는 report-copy 의 티어 빌더 바깥에서 만든다.
  // 방위·거리는 주소를 넣어야 생기는 값이라, 명식만으로 도는 빌더에 끼워 넣으면 자리가 어색하다.
  const taek = mks && mks.includes('宅')
    ? taekSection(input.jari || {}, weakElOf(c), c.dZhi, selYear, dateFromYmd(now))
    : null;
  if (taek) {
    sections.push({ mk: '宅', free: false, tier: 'full', t: taek.t,
      html: level >= 2 ? taek.html : '', teaser: taek.teaser });
  }

  // 후보 날짜 비교도 티어 빌더 바깥에서 만든다. 날짜가 손님 입력이라 명식만으로 도는 빌더와 결이 다르다.
  const cands = parseCands(input.cands);
  const purpose = isPurpose(input.purpose) ? input.purpose : '계약일';
  const bigyo = mks && mks.includes('較') && cands.length >= 2;
  const bigyoSecs = (lv: number): Section[] => bigyo ? [
    { mk: '較', free: true, tier: 'free', t: bigyoTitle(purpose, cands.length) + ' · 모두가 보는 칸', html: bigyoFreeHtml(purpose, cands) },
    { mk: '較詳', free: false, tier: 'full', t: '대표님 사주로 매긴 순위', html: lv >= 2 ? bigyoPaidHtml(c, purpose, cands) : '', teaser: bigyoTeaser(c, purpose, cands) },
  ] : [];
  sections.push(...bigyoSecs(level));

  // 분량 앵커: 전체(레벨 2) 기준 장·항목 수를 산출해 노출 (텍스트는 미전송 — 숫자만)
  const fullSecs = filt(buildTiered(c, today, s, worry, cli, legal, partner, ally, names, daeunMeta, nowYMD, 2, selYear, seunSelf, cc, true));
  if (taek) fullSecs.push({ mk: '宅', free: false, tier: 'full', t: taek.t, html: taek.html, teaser: taek.teaser });
  fullSecs.push(...bigyoSecs(2));
  const stage=input.cat==='daepyo'||ownerTogether?ownerStageOf(input.ownerStage):undefined;
  const focusId = input.focus?.id ?? (stage && (!input.focusId || input.focusId==='preview')?'card-business':input.focusId);
  const role = input.cat === 'daepyo' && focusId === CEO_ROLE_FOCUS ? ceoRoleChapter(c,stage) : null;
  const bid = input.cat === 'sajeong' && focusId === BID_CHECK.id ? bidCheckReading(c, sit) : null;
  const focusedChapter = bid ?? role;
  if (focusedChapter) {
    for (const list of [sections, fullSecs]) {
      const chapter = list.find(sec => sec.mk === focusedChapter.preview.sectionMk);
      if (chapter) {
        chapter.t = bid ? '이번 입찰의 점검 순서와 30일 투찰 길일' : '협업 · 직접 맡을 일과 담당자에게 넘길 일';
        chapter.teaser = focusedChapter.preview.next.join(' · ');
        if (chapter.html) chapter.html = focusedChapter.html + chapter.html;
      }
    }
  }
  const personal=input.cat==='daepyo' || input.cat==='strategy' || ownerTogether;
  const rhythm = personal ? ownerCycle(input, c, now, ownerTogether?sajuYearOf(ky,km,kd)+10:input.cat==='strategy'?ky+1:undefined) : undefined;
  const planKey=isDeep(input.cat)?input.cat:yearTogether?'annual':undefined;
  const fixedDate=input.catalogDate && /^20\d{2}-\d{2}-\d{2}$/.test(input.catalogDate)
    && dateFromYmd(input.catalogDate).toISOString().slice(0,10)===input.catalogDate ? input.catalogDate : now;
  const annual=v2 && (planKey==='annual'||planKey==='strategy')
    ? {date:fixedDate,rhythm:ownerCycle(input,c,fixedDate,Math.max(2027,Number(fixedDate.slice(0,4))+1))} : undefined;
  const plan=planKey?businessPlan(planKey,c,rhythm??annual?.rhythm??ownerCycle(input,c,now,ky+1),solo?null:input.partner,now,level>=2,{solo,annual}):null;
  const periodReading=input.cat==='decade'?decadeReading:input.cat==='newyear'?newYearReading:undefined;
  const throughYear=input.cat==='newyear'?2027:sajuYearOf(ky,km,kd)+10;
  const periodCycle=periodReading?rhythm??annual?.rhythm??ownerCycle(input,c,now,throughYear):undefined;
  const dated=periodReading && periodCycle && periodReading(c,periodCycle,level>=2);
  if(dated && periodReading && periodCycle && !ownerTogether) {
    sections.splice(0,sections.length,...dated.sections);
    const all=level>=2?dated:periodReading(c,periodCycle,true);
    fullSecs.splice(0,fullSecs.length,...all.sections);
  }
  if(ownerTogether && rhythm){
    const decade=dated??decadeReading(c,rhythm,true);
    sections.push(...decade.sections);
    fullSecs.push(...decade.sections);
  }
  if(plan){
    fullSecs.push(...plan.chapters);
    sections.push(...plan.chapters.map(ch=>({...ch,html:ch.free||level>=2?ch.html:''})));
  }
  if(yearTogether && input.cat!=='newyear' && annual){
    const fixed=newYearReading(c,annual.rhythm,true);
    sections.push(...fixed.sections);
    fullSecs.push(...fixed.sections);
  }
  if (rhythm) {
    const paragraphs=storyCards(ownerStory(c,rhythm));
    for(const list of [sections, fullSecs]) for(const chapter of list){
      if(chapter.html && paragraphs[chapter.mk]) chapter.html+=paragraphs[chapter.mk];
    }
  }
  const expansion = rhythm && growthChapter(rhythm);
  if (expansion) {
    for (const list of [sections, fullSecs]) {
      const chapter = list.find(sec => sec.mk === '士');
      if (!chapter) continue;
      chapter.t = '확장과 채용 · 3년 동안 살필 조건';
      chapter.teaser = expansion.preview.next.join(' · ');
      if (chapter.html) chapter.html = expansion.html + chapter.html;
    }
  }
  const growthFocus = focusId === 'card-growth' ? expansion?.preview : undefined;
  // 상세 사례는 해당 상품의 장에만 넣는다. 패스는 level 0이어도 발주처 한 장에만 적용된다.
  // 통합 보고서의 일부 장이나 다른 사람에게 공유된 기본 풀이로 넘어가지 않게 한다.
  if(isCatKey(input.cat)){
    const dates:Record<string,string>=datesTogether
      ? Object.assign({},...CALENDAR_KEYS.map(cat=>dateDepth({...input,cat},c,now,selYear)))
      : dateDepth(input,c,now,selYear);
    const cases=relationshipDepth(pairTogether?{...input,cat:'gunghap',ally:null}:input,c,now,selYear);
    function deepen(chapters:Section[],full:boolean){
      for(const ch of chapters){
        if(!ch.html || !mks?.includes(ch.mk))continue;
        if(ch.mk==='處'){
          if(ch.passLock!==false || (!full&&!premium))continue;
        }else if(ch.tier==='free' || (!full && level<(ch.tier==='taekil'?1:2)))continue;
        ch.html=(cases[ch.mk]??'')+ch.html+(dates[ch.mk]??'');
      }
    }
    deepen(fullSecs,true);
    deepen(sections,false);
  }
  // ★게이팅: 정밀값(precise)은 택일팩(레벨 1)부터 응답에 포함
  const gauge = level >= 1
    ? { dir: s.dir, band: [s.bandLo, s.bandHi] as [string, string], pos: s.pos, precise: s.precise }
    : { dir: s.dir, band: [s.bandLo, s.bandHi] as [string, string], pos: s.pos };

  let hero = reportHeroFor(input.cat, { c, s, level, focusId, nowYMD, cli, legal, partner, ally, seunSelf: seunSelf, selYear }); // 카테고리별 히어로
  if (growthFocus) hero = { ...hero, headline: growthFocus.question };
  // 후보 날짜 비교: 순위는 잠긴 칸이라 1순위 날짜를 히어로에 쓰지 않는다. 충 걸린 날 수만.
  if (bigyo && input.cat==='bigyo') {
    const ranked=rankCands(c, purpose, cands);
    const ch = ranked.filter(r => r.chung).length;
    hero = { score: 0, big: String(cands.length), unit: '개', label: BIGYO_LABEL[purpose] + ' 후보 날짜',
      headline: '고르신 날 가운데 <b>대표님께 맞는 날</b>을 가립니다',
      sub: ch ? '대표님 일지와 충하는 날 ' + ch + '개' : '대표님 일지와 충하는 날 없음', up: ch === 0 };
    const best=ranked[0];
    if(level>=2)hero={...hero,headline:best.label+' · '+BIGYO_LABEL[purpose]+' 후보 1순위',
      sub:'세 조건 중 '+best.passed+'개가 맞습니다. '+(best.weekend||best.holiday?'휴무일이라면 먼저 실제 접수 가능일을 확인하세요.':'약속한 마감일과 상대가 가능한 시간을 먼저 확인하세요.')};
  }
  if(input.cat==='ijeon'){
    const room=input.jari??{};
    const move=room.deg!=null && Number.isFinite(room.deg);
    const office=room.door!=null && room.desk!=null;
    const basis=office?'출입문 '+DIR8[room.door!]+'쪽 · 대표 자리 '+DIR8[room.desk!]+'쪽':'대표님 일지 '+ZHI_KO[c.dZhi];
    hero={score:0,big:move?dirOf(room.deg!).name:'자리',unit:move?'쪽':'',up:true,
      label:move?'이전 방향':'업무 공간',headline:move?'새 자리에서 매일 달라질 일은 무엇일까요?':'대표님의 일이 자주 끊기는 곳은 어디일까요?',
      sub:basis+' · '+(move?'이전 방향과 석 달간 이사 후보일을 살펴봅니다.':'배치와 일하는 동선을 살펴봅니다.')};
  }
  if(plan) hero=plan.hero;
  if(dated) hero=dated.hero;
  let appointments:Appointment[]|undefined;
  let calendarQuestion:string|undefined;
  if (input.cat==='calendar' && level<2) {
    const candidates=calendarDays(c,nowYMD).slice(0,10).filter(day=>day.topic==='계약');
    const [a,b]=candidates.map(day=>day.m+'월 '+day.d+'일');
    if(a&&b) calendarQuestion=a+'과 '+b+' 중 언제 견적을 '+(candidates.every(day=>day.off)?'준비할까요?':'건넬까요?');
  }
  if ((input.cat==='calendar' || datesTogether) && level>=2) {
    const days=calendarDays(c,nowYMD);
    appointments=contractPairs(days).map(({pick},i)=>({
      purpose:purposes[i],ymd:new Date(Date.UTC(pick.y,pick.m-1,pick.d)).toISOString().slice(0,10),off:pick.off,
    }));
    const dates=appointments.map(item=>{
      const {action,when,note}=appointmentLine(item);
      return action+' '+when.replace(ky+'년 ','')+(note?' ('+note+')':'');
    });
    if(input.cat==='calendar')hero={...hero,headline:dates.join(' · '),sub:'오늘부터 30일 안에서 비교한 세 날짜입니다. 거래처와 정한 약속과 실제 마감일을 먼저 지켜 주세요.'};
  }
  const who=input.name?.trim();
  const name=who && !['대표님','대표','우리 회사'].includes(who) ? who : '';
  const subject=stage?[name,stageTitle(stage)].filter(Boolean).join(' · '):
    !name?'대표님':name.endsWith('님')?name:name.endsWith('대표')?name+'님':name+' 대표님';
  const title=subject+' · '+GAN_KO[c.dGan]+ZHI_KO[c.dZhi]+' 일주';
  // 미리보기는 해당 상품이 실제로 잠긴 경우에만 제공한다. 구매 후에는 null로 지워진다.
  const locked = (mk:string) => sections.some(sec => sec.mk===mk && !sec.html && !sec.free);
  const purchasePreview = withTiming(input.cat==='daepyo' && locked(growthFocus?.sectionMk ?? role?.preview.sectionMk ?? '決') ? (growthFocus ?? role?.preview ?? cardPaidPreview(c, focusId,stage) ?? (stage?cardPaidPreview(c,'card-business',stage):representativePaidPreview(c)))
    : (!input.cat || input.cat==='sajeong') && locked('擇') ? (bid?.preview ?? taekilPaidPreview(c,ky,km,kd)) : null,rhythm,focusId,stage);
  const requested = entryQuestion(focusId, input.cat, !!input.ally && !input.partner);
  const fallback = input.focusId !== 'preview' ? null : input.cat === 'daepyo' ? representativePaidPreview(c) : input.cat === 'sajeong' ? taekilPaidPreview(c,ky,km,kd) : null;
  const saved = input.focus && sections.some(sec => sec.mk === input.focus!.mk) ? input.focus : null;
  const focusBase = saved ?? (requested ? { id: focusId!, question: stageQuestion(stage,focusId,requested.question), mk: requested.mk } : fallback ? { id: 'preview', question: fallback.question, mk: fallback.sectionMk } : null);
  const focus = focusBase ? { ...focusBase, ...(bid && { answer: bid.answer }), open: sections.some(sec => sec.mk === focusBase.mk && !!sec.html) } : null;
  const selected=input.cat==='daepyo'||ownerTogether?concernOf(input.concern):undefined;
  const consultation=selected && rhythm ? ownerConsult(c,rhythm,now,stage,selected.id,level>=2) : undefined;
  if(selected && focus) focus.question=concernQuestion(selected.id,stage);
  if((stage || selected) && focus) hero={...hero,headline:focus.question};
  const quote = personal && level >= 2 && sections.some(sec => sec.mk === '財' && sec.html)
    ? quoteExample(c) : undefined;
  const included=level>=2 && !consultation && personal && rhythm
    ?includedConsults(c,rhythm,now,stage):undefined;
  const nextTip=level>0 && isCatKey(input.cat)?nextExcerpt(input.cat,c,now,focusId,selected?.id,input.gender,rhythm,{solo,catalogVersion:input.catalogVersion}):undefined;
  const book=quote && ownerBook(c,rhythm!,focus,stage);
  if(ownerTogether && book)combineEarlyYears(book,sections);
  if(full){
    for(const section of sections)delete section.teaser;
    if(datesTogether){
      const preferred=catMks(input.cat)??[];
      sections.sort((a,b)=>Number(preferred.includes(b.mk))-Number(preferred.includes(a.mk)));
    }
  }
  const contents=full?sections:fullSecs;
  const items=contents.reduce((n,sec)=>n+(sec.html.match(/<p|<div class="cbrow|<div class="ssrow/g)||[]).length,0);
  const meta={chapters:contents.length,items};
  const productLabel=v2?offerFor(input)?.name:input.cat==='daepyo'?'대표 사주':undefined;
  return {asOf:now,...(v2&&{catalogVersion:2}),...(productLabel&&{productLabel}),...(solo&&{solo}),hasGender:input.gender==='M'||input.gender==='F',
    ...(included && {included}),...(consultation && {consultation}),...(calendarQuestion && {calendarQuestion}),...(appointments && {appointments}), invite:reportInvite(c,input.cat), ...(nextTip && {nextTip}), ...(quote && { quote, months:decisionMonths(c,now), book }), rhythm, focus, journey: cleanJourney(input.journey), title, dayMaster: c.dayMasterEl, wonguk: wonguk(c), gauge, hero, sections, meta, purchasePreview,
    selYear, seun: { hanja: seunSelf.hanja, rel: seunSelf.rel, tilt: seunSelf.tilt } };
}
