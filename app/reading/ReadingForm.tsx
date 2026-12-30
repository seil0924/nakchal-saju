'use client';
import {attachMonth} from '@/lib/book-position';
import BasicReading, {hasBasicReading,ReadingOpening} from '@/app/_components/BasicReading';
import { readingForYear } from '@/lib/reading-session';
import { usePaymentReturn } from '@/app/_components/usePaymentReturn';
import PaidBook from '@/app/_components/PaidBook';
import ReportDownload from '@/app/_components/ReportDownload';
import type {OwnerBook} from '@/lib/owner-book';
import { TigerGlyph, TigerScene, TigerLoader, ReadingMeter, LuckyCoin } from '@/app/_components/TigerMotion';
import NewYearLunar from '@/app/_components/NewYearLunar';
import BirthCity from '@/app/_components/BirthCity';
import { koreaCity } from '@/lib/korea-city';
import { usePurchaseNotice } from '@/app/_components/usePurchaseNotice';
import OwnerShortcuts from '@/app/_components/OwnerShortcuts';
import DecisionCalendar from '@/app/_components/DecisionCalendar';
import type { DecisionMonths } from '@/lib/decision-months';
import CashRunway from '@/app/_components/CashRunway';
import QuotePractice from '@/app/_components/QuotePractice';
import type { QuoteExample } from '@/lib/quote-example';
import OwnerRhythm from '@/app/_components/OwnerRhythm';
import type { OwnerCycle } from '@/lib/owner-cycle';
import { ReadingArt } from '@/app/_components/Mascot';
import { readingOrder, RANK } from '@/lib/reading-order';
import ReadingSectionTitle from '@/app/_components/ReadingSectionTitle';
import ChapterHeading from '@/app/_components/ChapterHeading';
import OwnerAnswer, { firstAnswer } from '@/app/_components/OwnerAnswer';
import ReadingFocus from '@/app/_components/ReadingFocus';
import { BID_CHECK, CEO_ROLE_FOCUS, entryQuestion, firstReadingSection, purchasedSection, type Focus } from '@/lib/reading-focus';
import { businessTopicOfFocus } from '@/lib/business-reading';
import { readBusinessBirth } from '@/lib/business-device';
import { readBirthPass, withoutBirthParams } from '@/lib/birth-pass';
import { gaEvent } from '@/lib/ga';
import {useOwnerStage} from '@/app/_components/OwnerStagePicker';
import {ownerConcerns, concernQuestion,type OwnerConcern} from '@/lib/owner-concern';
import {stageNames,stageQuestion} from '@/lib/owner-stage';
import { cleanJourney, type Journey } from '@/lib/funnel';
import FunnelObserver from '@/app/_components/FunnelObserver';
import { recordSoloEntry, recordAction } from '@/lib/visit-client';
import { newJourney, trackFunnel } from '@/lib/funnel-client';
import PaidReadingPreview from '@/app/_components/PaidReadingPreview';
import type { PaidPreview } from '@/lib/paid-preview';
import Checkout from '@/app/_components/Checkout';
import SupportLinks from '@/app/_components/SupportLinks';
import { startPurchase, requestJSON, PurchaseError, PURCHASE_PENDING } from '@/lib/purchase-client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { offerFor, needsLongCycle } from '@/lib/offers';
import { PRICE_BALJU_PASS, won } from '@/lib/constants';
import { chartFromInput, sipsungPreview, GAN, ZHI, EL, GAN_ELc, ZHI_ELc, SIP, SIJIN, SIJIN_MID } from '@/lib/preview';
import { recordReport, listVault } from '@/lib/vault';
import { CLIENTS, isCoreClient } from '@/lib/clients';
import { purchaseGuide } from '@/lib/purchase-guide';
import { isDeep, isCatKey, productOfMk, catUI } from '@/lib/report-categories';
import { parseCands, isPurpose, BIGYO_MIN, BIGYO_LABEL, type BigyoPurpose } from '@/lib/bigyo-input';
import { saveDateShortlist } from '@/lib/bigyo-shortlist';
import WonGuk, { type Pillar } from '@/app/_components/WonGuk';
import { BID_CONDITIONS, birthDateError, readNumericBirth, relatedDateError, relatedSolarDate, birthMonthDays, updateBirthParts, validBirthTime, displayBirth } from '@/lib/reading-input';
import { requestReading } from '@/lib/reading-request';
import './reading.css';
import DateSelect from '@/app/_components/DateSelect';
import PersonPicker from '@/app/_components/PersonPicker';
import ClientPicker from '@/app/_components/ClientPicker';
import { type BuyerState } from '@/app/_components/BuyerFields';
import { type Person, type PersonKind, peopleOf, migrateLegacy } from '@/lib/people';
import SavedBirth, { RememberChoice } from '@/app/_components/SavedBirth';
import { kstYmd } from '@/lib/kst';
import { rememberBirth } from '@/lib/recent-birth';
import YearBar from '@/app/_components/YearBar';
import TrustStrip from '@/app/_components/TrustStrip';
import TaekilAccess from '@/app/_components/TaekilAccess';
import { markResultSeen } from '@/app/_components/AddToHome';
import { preloadKcp } from '@/app/_components/kcpPay';
import { getScope, sget, sset } from '@/lib/scope';
import { getTok, setTok, tokParam } from '@/lib/rtok';
import InviteShare from '@/app/_components/InviteShare';
import type {Invitation} from '@/lib/invitation';

type Section = { mk: string; free: boolean; tier: 'free' | 'taekil' | 'full'; t: string; html: string; teaser?: string; passLock?: boolean };
type Gauge = { dir: string; band: [string, string]; pos: number; precise?: string };
type Hero = { score: number; big?: string; unit?: string; label: string; headline: string; sub: string; up: boolean };
type Result = { catalogVersion?:2;solo?:boolean;hasGender?:boolean; consultation?:import('@/lib/owner-concern').Consultation; asOf?:string; invite?:Invitation; book?:OwnerBook; token?:string; months?: DecisionMonths; quote?: QuoteExample; rhythm?: OwnerCycle; focus?: Focus | null; journey?: Journey | null; reportId: string; title: string; wonguk?: Pillar[]; gauge: Gauge; hero: Hero; sections: Section[]; purchasePreview?: PaidPreview | null; meta?: { chapters: number; items: number }; selYear?: number; seun?: { hanja: string; rel: string; tilt: number }; admin?: boolean; level?: number };

const BID_TYPES = ['관급 공사', '민간 공사', '용역', '물품·구매', '아직 미정'];
const currentYear = Number(kstYmd().slice(0, 4));
const YEARS = Array.from({ length: currentYear - 1899 }, (_, i) => currentYear - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const readingScroll = (): ScrollBehavior => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

// 관계 유형 (사주아이식: 유형 선택 → 대상 저장/재사용)
const REL_KINDS = [
  { key: 'client', label: '발주처 궁합', sub: '설립일', ph: '예) 한국도로공사' },
  { key: 'partner', label: '동업 궁합', sub: '생년월일', ph: '예) 김대영 대표' },
  { key: 'ally', label: '협정 궁합', sub: '회사 설립일', ph: '예) 대영토건(주)' },
] as const;
type RelKind = 'client' | 'partner' | 'ally';
type Target = { kind: RelKind; name: string; date: string };
const LS_KEY = 'nakchal_saved_targets_v1';
// 카테고리별 '혹하게 하는' 컨셉 훅 — 입력 화면 상단에서 몰입을 잡는다.
const HOOK: Record<string, { seal: string; t: string; d: string }> = {
  duo: { seal:'伴',t:'같은 거래를 두고 의견이 다르다면?',d:'대표와 동업자의 양력 환산 생일로 두 사람의 기본 성향을 무료로 대조해요. 동업자의 동의를 받고 양력 생일을 추가해 주세요.' },
  decade: {seal:'財',t:'매출이 늘 때와 돈이 모일 때가 다를까요?',d:'올해의 재물운과 대운을 무료로 읽습니다. 성별은 대운이 흐르는 방향을 정하는 데 필요합니다.'},
  newyear: {seal:'丁',t:'2027년, 내 사업은 무엇이 달라질까요?',d:'개인 보고서의 1~2월을 무료로 읽어 보세요. 구매하면 3~12월과 네 분기의 흐름, 계약과 수금 사례가 열립니다.'},
  annual: { seal:'年',t:'앞으로 열두 달, 무엇을 바꿀까요?',d:'지금 세운과 첫 질문은 무료예요. 상세 분석은 조회한 절기월부터 열두 달간 네 가지 운세와 세 달마다 확인할 기준을 담아요.' },
  strategy: { seal:'策',t:'두 사람이 함께할 첫 90일',d:'동업자의 동의를 받고 양력 생일을 추가해 주세요. 대표 사주 10년·동업 심층·한 해 사업운을 포함해요. 확인된 단품 구매액은 주문할 때 빼 드려요.' },
  daepyo:  { seal: '鏡', t: '내 사업은 언제 운이 트일까요?', d: '사업운·금전운·계약운·동업운을 함께 읽어요. 기본 성향과 풀이 한 대목까지 무료예요. 개인 대운도 보려면 아래에서 성별을 선택하세요.' },
  sajeong: { seal: '率', t: '성함과 생년월일을 입력해주세요', d: '오늘의 해석과 7일 흐름은 무료입니다. 태어난 시간을 몰라도 시작할 수 있습니다.' },
  balju:   { seal: '宮', t: '이 발주처와 잘 맞을까요?', d: '발주처 설립일과 대표님 사주로 본 궁합 점수와 근거, 거래 전에 먼저 볼 조건 한 가지를 무료로 확인하세요.' },
  gunghap: { seal: '合', t: '손을 잡기 전에 무엇부터 정할까요?', d: '두 사람의 궁합 점수와 관계 요약을 무료로 확인하세요.' },
  daeun:   { seal: '運', t: '우리 회사는 지금 어느 시기일까요?', d: '법인 설립일로 본 현재 대운 구간과 올해의 요약을 무료로 읽어보세요.' },
  calendar:{ seal: '曆', t: '이달, 언제 움직이고 언제 멈출까', d: '30일 기본 달력과 이번 주 요약은 무료예요.' },
  bigyo:   { seal: '較', t: '고르신 날 가운데, 대표님께 맞는 날은', d: '후보 날짜의 기본 비교는 무료예요. 개인별 순위와 추천 시간은 선택 구매입니다.' },
  calendar_year: { seal: '曆', t: '앞으로 12개월, 어느 달에 무엇을 할까요?', d: '제안·수금·납기 일정을 달별로 살펴봐요. 이달과 다음 달은 무료입니다.' },
};
function dedupe<T>(arr: T[], keyFn: (x: T) => string): T[] {
  const seen = new Set<string>(); const out: T[] = [];
  for (const x of arr) { const k = keyFn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out;
}

// initialCat: 서버(page.tsx)가 ?cat= 을 읽어 넘겨준다.
// 예전에는 이 값을 useEffect 안에서만 읽어서, 서버 HTML 에는 카테고리가 비어 있었다 —
// "이걸 알게 됩니다"가 하이드레이션 뒤에야 나타나 구글이 못 봤다.
export default function ReadingForm({ initialCat = '' }: { initialCat?: string }) {
  const [f, setF] = useState({
    name: '', cal: 'solar' as 'solar' | 'lunar', leap: false,
    // 대표 사주에서 성별을 선택하면 개인 대운의 방향을 계산한다. 시간은 '모름'이 기본 — 예전엔 '예 · 09:20'이 미리 골라져 있어
    // 손대지 않고 넘어간 사람이 전부 09:20생(巳時)으로 계산됐다(2026-09-14).
    birth: '', city: '', gender: '' as '' | 'M' | 'F',
    timeMode: 'N' as 'Y' | 'grid' | 'N', time: '', sijin: -1,
    legal: '', company: '', client: '', partner: '', ally: '',
    bidType: '', condition: '', worry: '',
  });
  const [res, setRes] = useState<Result | null>(null);
  const [level, setLevel] = useState(0);              // 0 무료 · 1 택일팩 · 2 전체
  // 펼친 장. 결과가 9,500px(스크롤 12번)까지 길어져 핵심이 묻혔다 — 첫 장만 펼치고 나머지는 제목으로 둔다.
  const [expanded, setExpanded] = useState<number[]>([]);
  const [sku, setSku] = useState<'taekil' | 'full'>('full');
  const [confirm, setConfirm] = useState(false);
  const [modal, setModal] = useState(false);
  const [passMode, setPassMode] = useState(false);   // 발주처 프리미엄 패스 결제 모드
  // 결제 창의 구매자 칸(성함·휴대폰·동의). 로그인 대신 이 번호로 산 것을 묶는다(2026-10-23, lib/buyer).
  const [buyer, setBuyer] = useState<BuyerState>({ name: '', phone: '', agree: false });
  const setBuyerPart = (p: Partial<BuyerState>) => setBuyer(b => ({ ...b, ...p }));
  useEffect(() => { if (modal && !otherPerson) setBuyer(b => ({ ...b, name: b.name || f.name })); /* eslint-disable-next-line */ }, [modal]);
  const buyerBody = () => ({ buyerName: buyer.name, buyerPhone: buyer.phone, agree: buyer.agree });
  const [busy, setBusy] = useState(false);
  // 결제 재진입 가드. setBusy 는 다음 렌더에야 반영돼서 같은 틱에 두 번 들어오는 걸 못 막는다 —
  // 실제로 버튼 한 번에 /api/payment/prepare 가 두 번 나갔다. ref 는 즉시 바뀐다.
  const paying = useRef(false);
  const [err, setErr] = useState('');
  const mode=useOwnerStage();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [concern,setConcern]=useState<OwnerConcern>();
  const [focusId, setFocusId] = useState<string | undefined>(undefined);
  const [entrySource, setEntrySource] = useState<'home' | 'ceo' | 'sajang' | ''>('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; birth?: string; time?: string; gender?:string }>({});
  const [dateNotice, setDateNotice] = useState('');
  const [pickBirth, setPickBirth] = useState(false);
  const [birthDraft, setBirthDraft] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState(false);
  const generating = useRef(false);
  const reportRequest = useRef<AbortController | null>(null);
  useEffect(() => () => reportRequest.current?.abort(), []);
  const [consent, setConsent] = useState(false);
  const [prog, setProg] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [purchased, setPurchased] = useState(false);     // 결제 후 개봉 연출
  const [cat, setCat] = useState(isCatKey(initialCat) ? initialCat : ''); // 카테고리(대표·택일·발주처·궁합·대운)
  const [bp, setBp] = useState({ y: 0, m: 0, d: 0 }); // 생년월일 3분할 선택 누적
  const [picker, setPicker] = useState<{ open: boolean; kind: PersonKind }>({ open: false, kind: 'self' });
  const [remember, setRemember] = useState(true);
  const [otherPerson, setOtherPerson] = useState(false);
  const [showSavedBirth, setShowSavedBirth] = useState(false);
  const [more, setMore] = useState(false);
  const [clientPick, setClientPick] = useState(false);   // 발주처 고르기 창(입력 화면 안에서)   // 성함·시간·성별: 접어 두고 필요한 사람만 연다
  const [solo,setSolo]=useState(false);
  const soloMode=cat==='strategy'&&solo;
  useEffect(()=>{if(soloMode)recordSoloEntry();},[soloMode]);
  const catInfo = offerFor({cat,solo:soloMode});
  const startsBidCheck = cat === 'sajeong' && focusId !== 'preview';
  const entryPrompt = startsBidCheck ? BID_CHECK.question :
    entrySource === 'home' || focusId?.startsWith('card-') || focusId === CEO_ROLE_FOCUS || businessTopicOfFocus(focusId) ? stageQuestion(cat==='daepyo'?mode.stage:undefined,focusId,entryQuestion(focusId, cat)?.question ?? '') : null;
  const bidCheck = res?.focus?.id === BID_CHECK.id;
  const ui = catUI(soloMode?'annual':cat);   // 카테고리별 UI 스키마(단일 소스)
  // 카테고리 개별 결제가 (카테고리 모드면 단일가, 아니면 sku 기준가)
  const unlockPrice = catInfo ? catInfo.price : 0;   // 카테고리 전용: 무카테고리는 개별 상품으로만 결제
  // 브라우저 탭 제목을 상품 이름으로 맞춘다(2026-12-01). 이 화면은 정적 파일이라 서버 제목은 늘 투찰 택일이다.
  // 그래서 발주처 사주·대표 사주로 들어와도 탭에는 '오늘, 넣을 날인가: 투찰 택일'이 떴다. 검색에 나가는 제목은 그대로 둔다.
  useEffect(() => { if (catInfo && cat !== 'sajeong') document.title = `${catInfo.name} · 낙찰사주`; }, [cat, catInfo]);
  const set = (k: string, v: any) => setF(s => ({ ...s, [k]: v }));
  const focusField = (id: string) => requestAnimationFrame(() => {
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'center', behavior: readingScroll() });
  });
  useEffect(() => {
    const id = res ? 'rd-result-title' : prog ? 'rd-progress-title' : confirm ? 'rd-review-title' : null;
    if (id) requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' });
    });
  }, [res?.reportId, confirm, prog]);


  // 관계 대상: 추가 목록 + 저장(재사용)
  const [targets, setTargets] = useState<Target[]>([]);
  const [addKind, setAddKind] = useState<RelKind>('client');
  const [addName, setAddName] = useState('');
  const [addDate, setAddDate] = useState('');
  const [saved, setSaved] = useState<Target[]>([]);
  const [cbOpen, setCbOpen] = useState(false); // 발주처 검색 셀렉트 열림
  // 자리 사주(宅) 핸드오프 — /jari 에서 이미 잰 값만 받는다.
  // 좌표가 아니라 방위각·거리라서 보관함에 남겨도 브이월드 조건을 어기지 않는다.
  const [jari, setJari] = useState<{ deg?: number; km?: number; door?: number; desk?: number } | null>(null);
  // 후보 날짜 비교(較) 핸드오프 — /taekil 에서 고른 날짜와 무엇을 하려는 날인지.
  const [bigyo, setBigyo] = useState<{ purpose: BigyoPurpose; cands: string[] } | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); preloadKcp(); }, []);
  useEffect(() => { try { const s = sget(LS_KEY); if (s) setSaved(JSON.parse(s)); } catch {} }, []);
  // 한 번만 쓰는 전달값을 개발 모드의 effect 재실행 때 빈 값으로 덮지 않는다.
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    try {
      const p = new URLSearchParams(window.location.search);
      // 회사 사주에서 확인한 법인을 그대로 이어 본다. 대표 생일과는 별도 입력이다.
      const legalDate = p.get('ld');
      if (p.get('cat') === 'daeun' && legalDate && !relatedDateError(legalDate)) {
        setF(s => ({ ...s, legal: legalDate, company: (p.get('ln') || '').trim().slice(0, 40) }));
      }
      const ck = p.get('ck') as RelKind | null, cn = p.get('cn'), cd = p.get('cd');
      if (ck && cd && ['client', 'partner', 'ally'].includes(ck)) {
        setAddKind(ck);
        setTargets(prev => [...prev.filter(x => x.kind !== ck), { kind: ck, name: cn || '', date: cd }]);
      }
      // 닮은 CEO(/ceo)에서 넘어온 경우 대표 생년월일·성함 프리필
      const fromBusiness = p.get('from') === 'business';
      // 생년월일·성함은 주소로 받지 않는다(lib/birth-pass). 옛 링크의 b·n 은 한 번 읽고 주소에서 지운다.
      const pass = fromBusiness ? null : readBirthPass(window.location.search);
      if(p.get('cat')==='daepyo' && pass?.ownerStage) mode.select(pass.ownerStage);
      setRemember(!pass?.skipSave);
      setOtherPerson(fromBusiness || !!pass?.other);
      const transfer = fromBusiness ? readBusinessBirth(p.get('h')) : pass;
      const b = transfer?.birth ?? p.get('b'), n = pass?.name ?? p.get('n');
      const bare = withoutBirthParams(window.location.pathname, window.location.search);
      if (bare) window.history.replaceState(window.history.state, '', bare);
      if (b && /^\d{4}-\d{2}-\d{2}$/.test(b)) {
        const cal = transfer?.cal ?? (p.get('cal') === 'lunar' ? 'lunar' : 'solar');
        const leap = transfer?.leap ?? (cal === 'lunar' && p.get('leap') === '1');
        const time = pass?.time ?? (validBirthTime(p.get('time')) ? p.get('time')! : '');
        const gender = pass?.gender ?? p.get('gender');
        setF(s => ({ ...s, birth: b, city: pass?.city || '', name: n || s.name, cal, leap, time, timeMode: time ? 'Y' : 'N', sijin: -1, gender: gender === 'M' || gender === 'F' ? gender : s.gender }));
        const [yy, mm, dd] = b.split('-').map(Number); setBp({ y: yy, m: mm, d: dd });
        const source = p.get('from');
        // 직전에 검증한 생일만 요약한다. 주소의 옛 매개변수나 보관함에서 읽은 값은 직접 확인한다.
        if (pass || (fromBusiness && transfer)) {
          setShowSavedBirth(true);
        }
        setEntrySource(p.get('cat') === 'daepyo' && (source === 'home' || source === 'ceo' || source === 'sajang') ? source : '');
      }
      // ?cat= 은 여기서 읽는다. 서버(page.tsx)가 읽으면 이 화면이 정적 파일이 되지 못해
      // 접속마다 서버 렌더가 되고, 그게 Vercel CPU 로 그대로 나간다(2026-09-21).
      const ct = p.get('cat');
      setFocusId(p.get('q') || undefined);
      const from = p.get('from');
      const source = from === 'home' || from === 'ceo' || from === 'sajang' ? from : 'direct';
      const nextJourney=cleanJourney({id:p.get('j'), source, cat:ct, edition:2}) ?? newJourney(source,ct||'');
      setJourney(nextJourney); trackFunnel(nextJourney, 'input_view');
      if (isCatKey(ct)) { setSolo(ct==='strategy'&&p.get('solo')==='1'); setCat(ct); if (ct === 'gunghap'||ct==='duo'||ct==='strategy') setAddKind('partner'); }
      // /jari → /reading 핸드오프. 숫자만 받고, 범위를 벗어나면 조용히 버린다.
      const num = (v: string | null, lo: number, hi: number) => { const n = Number(v); return v !== null && Number.isFinite(n) && n >= lo && n <= hi ? n : undefined; };
      const dg = num(p.get('dg'), 0, 360), km = num(p.get('km'), 0, 20000);
      const dr = num(p.get('dr'), 0, 7), dk = num(p.get('dk'), 0, 7);
      if (dg !== undefined || dr !== undefined) setJari({ deg: dg, km, door: dr, desk: dk });
      // 자리 사주는 주소(방위)가 먼저다. 그것 없이 여기 오면 생년월일을 다 넣은 뒤에야 '주소부터 넣으라'는 말을 듣고 막혔다(2026-10-23).
      // 처음부터 주소를 넣는 화면으로 보낸다. 뒤로 가기가 다시 여기로 오지 않게 replace.
      else if (ct === 'ijeon') { window.location.replace('/jari'); return; }
      // 후보 날짜 비교는 날짜가 먼저다. 없거나 하나뿐이면 날짜 고르는 화면으로 보낸다.
      if (ct === 'bigyo') {
        const pp = p.get('p'), cs = parseCands(p.get('d'));
        const pu: BigyoPurpose = isPurpose(pp) ? pp : '계약일';
        if (cs.length < BIGYO_MIN) { window.location.replace('/taekil/' + encodeURIComponent(pu) + '#bigyo'); return; }
        setBigyo({ purpose: pu, cands: cs });
      }
    } catch {}
  }, []);
  function persistSaved(list: Target[]) { setSaved(list); try { sset(LS_KEY, JSON.stringify(list)); } catch {} }
  function addTarget() {
    if (!addDate) { setErr('대상의 날짜를 넣어주세요.'); return; }
    setErr('');
    const t: Target = { kind: addKind, name: addName.trim() || REL_KINDS.find(k => k.key === addKind)!.label, date: addDate };
    setTargets(prev => [...prev.filter(x => x.kind !== t.kind), t]); // 유형별 1개
    if (!saved.some(x => x.kind === t.kind && x.name === t.name && x.date === t.date)) persistSaved([t, ...saved].slice(0, 12));
    setAddName(''); setAddDate('');
  }
  const removeTarget = (kind: RelKind) => setTargets(prev => prev.filter(x => x.kind !== kind));
  const quickFill = (t: Target) => { setAddKind(t.kind); setAddName(t.name); setAddDate(t.date); };
  const kindLabel = (k: RelKind) => REL_KINDS.find(r => r.key === k)!.label;

  // 로그인/이 기기 저장 — 대표·법인 프로필을 한 번 넣으면 다음부터 골라 쓴다 (사주아이식)
  const LEGAL_KEY = 'nakchal_legal_v1';
  const [multipleProfiles, setMultipleProfiles] = useState(false);
  const [savedLegal, setSavedLegal] = useState<any[]>([]);
  useEffect(() => {
    // PersonPicker에 실제로 있는 이 브라우저의 본인 목록만 센다.
    const refresh = () => setMultipleProfiles(peopleOf('self').length > 1);
    migrateLegacy();
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('nv:people', refresh);
    try { const b = sget(LEGAL_KEY); if (b) setSavedLegal(JSON.parse(b)); } catch {}
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('nv:people', refresh);
    };
  }, []);
  // 로그인 계정에 저장된 사주/대상 불러오기 (기기가 바뀌어도 이어짐 · 사주아이식)
  useEffect(() => {
    if (getScope() === 'guest') return;
    fetch('/api/charts').then(r => r.json()).then(d => {
      const cs: any[] = d?.charts || [];
      const legals = cs.filter(c => c.kind === 'legal').map(c => ({ company: c.name || '', legal: c.birth_date }));
      const tgts = cs.filter(c => ['client', 'partner', 'ally'].includes(c.kind)).map(c => ({ kind: c.kind as RelKind, name: c.name || '', date: c.birth_date }));
      if (legals.length) setSavedLegal(prev => dedupe([...legals, ...prev], (x: any) => x.legal + '|' + x.company).slice(0, 12));
      if (tgts.length) setSaved(prev => dedupe([...tgts, ...prev], (x: any) => x.kind + '|' + x.date + '|' + x.name).slice(0, 20));
    }).catch(() => {});
  }, []);
  function saveSelfProfile() {
    if (!f.birth) return;
    rememberBirth({ name: f.name, birth: f.birth, time: effTime || undefined, city: f.timeMode === 'Y' ? f.city : undefined,
      gender: f.gender, cal: f.cal, leap: f.leap });
  }
  function saveLegalProfile() {
    if (!f.legal) return;
    const p = { company: f.company, legal: f.legal };
    setSavedLegal(prev => { const nx = [p, ...prev.filter(x => !(x.legal === p.legal && x.company === p.company))].slice(0, 8); try { sset(LEGAL_KEY, JSON.stringify(nx)); } catch {} return nx; });
  }
  function loadSelf(p: any) { setBirthDraft(null); setF(s => ({ ...s, name: p.name || '', birth: p.birth, city: koreaCity(p.city) || '', gender: p.gender || '', cal: p.cal || 'solar', leap: !!p.leap, timeMode: p.timeMode || 'N', time: p.time || '', sijin: p.sijin ?? -1 })); const [yy, mm, dd] = String(p.birth).split('-').map(Number); setBp({ y: yy, m: mm, d: dd }); }
  function loadLegalProfile(p: any) { setF(s => ({ ...s, company: p.company || '', legal: p.legal })); }
  // 통합 사람/업체 시트에서 선택 → 해당 슬롯 채우기
  function handlePick(pp: Person) {
    if (pp.kind === 'self') {
      setOtherPerson(false);
      setBirthDraft(null);
      setF(s => ({ ...s, name: pp.name || '', birth: pp.date, city: koreaCity(pp.city) || '', gender: pp.gender || '', cal: pp.cal || 'solar', leap: !!pp.leap, timeMode: pp.timeMode !== 'N' && pp.time ? 'Y' : 'N', time: pp.time || '', sijin: -1 }));
      const [yy, mm, dd] = String(pp.date).split('-').map(Number); setBp({ y: yy, m: mm, d: dd });
    } else if (pp.kind === 'legal') {
      setF(s => ({ ...s, company: pp.name || '', legal: relatedSolarDate(pp.date, pp.cal, pp.leap) }));
    } else {
      setTargets(prev => [...prev.filter(x => x.kind !== pp.kind), { kind: pp.kind as RelKind, name: pp.name || kindLabel(pp.kind as RelKind), date: relatedSolarDate(pp.date, pp.cal, pp.leap) }]);
    }
    setErr(''); setFieldErrors({});
  }
  const yr2 = (d: string) => (d || '').slice(2);

  const effTime = f.timeMode === 'Y' ? f.time : f.timeMode === 'grid' ? SIJIN_MID[f.sijin] ?? null : null;
  const situation = f.bidType ? [f.bidType, f.condition].filter(Boolean).join(' · ') : '';

  // 실시간 명식 미리보기 (클라이언트 계산 — 사정률 정밀값은 서버에서만)
  const chart = useMemo(() => !birthDateError(f.birth, f.cal, f.leap) && (f.timeMode === 'N' || validBirthTime(effTime)) ? chartFromInput(f.birth, effTime, f.cal, f.leap, f.timeMode === 'Y' ? f.city : undefined) : null, [f.birth, effTime, f.cal, f.leap, f.timeMode, f.city]);
  const sip = chart ? sipsungPreview(chart) : null;
  const dom = sip ? sip.indexOf(Math.max(...sip)) : 0;

  function pill(lb: string, g: number, z: number, day = false) {
    return (
      <div className={'pilc' + (day ? ' day' : '')}>
        <div className="lb">{lb}</div>
        <div className="g" data-ink={GAN_ELc[g]}>{GAN[g]}</div>
        <div className="z" data-ink={ZHI_ELc[z]}>{ZHI[z]}</div>
        <div className="sb">{EL[GAN_ELc[g]]}·{EL[ZHI_ELc[z]]}</div>
      </div>
    );
  }

  async function submit() {
    if (busy || generating.current) return;
    setErr('');
    if(cat==='daepyo' && !mode.requireStage()) { recordAction('stage_missing'); return; }
    const errors = {
      name: f.name.trim() ? '' : '성함을 입력해주세요. 리포트 제목에 사용합니다.',
      birth: !pickBirth && !f.birth ? '생년월일을 숫자 8자리로 입력해주세요.' : birthDateError(f.birth, f.cal, f.leap),
      time: f.timeMode === 'N' || validBirthTime(effTime) ? '' : '태어난 시간을 골라주세요. 모르면 ‘모름’으로 진행할 수 있습니다.',
    };
    if (!errors.birth && relatedSolarDate(f.birth, f.cal, f.leap) > kstYmd()) errors.birth = '오늘까지의 생년월일을 입력해 주세요.';
    setFieldErrors(errors);
    if (errors.name || errors.birth || errors.time) recordAction(errors.birth?'birth_error':'input_invalid');
    if (errors.name) { focusField('rd-name'); return; }
    if (errors.birth) { setShowSavedBirth(false); focusField(!pickBirth ? 'rd-birth-digits' : !bp.y ? 'rd-year' : !bp.m ? 'rd-month' : 'rd-day'); return; }
    if (errors.time) { setShowSavedBirth(false); setMore(true); focusField('rd-time-options'); return; }
    if (f.legal && relatedDateError(f.legal)) { setErr('회사 설립일을 다시 확인해주세요. 선택한 달에 있는 날짜여야 합니다.'); return; }
    if (targets.some(t => relatedDateError(t.date))) { setErr('상대방의 날짜를 다시 확인해주세요. 선택한 달에 있는 날짜여야 합니다.'); return; }
    // 카테고리별 필수 입력 안내
    const req = ui.requires;   // 카테고리 필수 입력(스키마 기반)
    if (req==='gender' && !f.gender) {
      setFieldErrors(x=>({...x,gender:'대운의 방향을 계산하려면 성별을 선택해 주세요.'}));
      focusField('rd-required-gender');return;
    }
    if (req === 'legal' && !f.legal) { setErr('회사 대운은 법인 설립일이 필요합니다. 아래 「회사 정보」에 설립일을 넣어주세요.'); document.getElementById('cocard')?.scrollIntoView({ behavior: readingScroll() }); return; }
    // 빠진 칸으로 화면을 옮긴다. 안내만 띄우면 아래 결제 막대에 가려 손님이 못 봤다(2026-10-23 협정·궁합에서 대표 지적).
    const toRel = () => setTimeout(() => document.getElementById('relcard')?.scrollIntoView({ behavior: readingScroll(), block: 'center' }), 50);
    if (req === 'client' && !targets.some(t => t.kind === 'client')) { setErr('발주처를 먼저 골라 주세요.'); setTimeout(() => document.getElementById('baljupick')?.scrollIntoView({ behavior: readingScroll(), block: 'center' }), 50); setClientPick(true); return; }
    if ((cat==='duo'||(cat==='strategy'&&!soloMode)) && !targets.some(t=>t.kind==='partner'&&t.date&&t.date<=kstYmd())) {
      setErr('동업자의 양력 생년월일을 추가하세요. 미래 날짜는 입력할 수 없습니다.'); toRel();return;
    }
    if (req === 'partnerOrAlly' && !targets.some(t => t.kind === 'partner' || t.kind === 'ally')) { setErr('동업 또는 협정 상대를 먼저 추가해 주세요. 위 관계·궁합 칸에서 고르거나 새로 넣을 수 있습니다.'); toRel(); return; }
    // 자리 사주는 주소·방위가 있어야 읽을 게 생긴다. 없이 팔면 빈 리포트가 나간다.
    if (cat === 'bigyo' && !bigyo) { setErr('비교할 날짜가 없습니다. 택일 화면에서 날짜를 두세 개 고른 뒤 다시 오세요.'); return; }
    if (cat === 'ijeon' && !jari) { setErr('자리 사주는 사무실 주소와 방위가 필요합니다. 「자리 사주」 화면에서 주소를 넣고 다시 오세요.'); return; }
    recordAction('review_view');
    setConfirm(true); // 결과를 만들기 전에 달력 기준과 날짜를 확인한다.
  }

  async function run() {
    if (generating.current) return;
    generating.current = true; setPurchased(false); setRecovery(false);
    const controller = new AbortController();
    reportRequest.current = controller;
    setErr('');
    setConfirm(false); setBusy(true); setLevel(0); setProg(true);
    try {
      const tg = (k: RelKind) => targets.find(t => t.kind === k);
      const body = {
        name: f.name, birth: f.birth, time: f.timeMode === 'N' ? null : effTime,
        cal: f.cal, leap: f.leap, city: f.timeMode === 'Y' ? f.city || undefined : undefined, gender: f.gender || undefined,
        legal: f.legal || null, legalName: f.company || undefined,
        client: tg('client')?.date || null, clientName: tg('client')?.name, clientCore: isCoreClient(tg('client')?.name),
        partner: tg('partner')?.date || null, partnerName: tg('partner')?.name,
        ally: tg('ally')?.date || null, allyName: tg('ally')?.name,
        situation, worry: f.worry, cat: cat || undefined,solo:soloMode||undefined, focusId, concern:cat==='daepyo'&&!focusId?concern:undefined, journey:journey?.cat===cat ? journey : newJourney('direct',cat), ownerStage:cat==='daepyo'?mode.stage:undefined,
        jari: jari || undefined,
        cands: bigyo?.cands, purpose: bigyo?.purpose,
      };
      const r = await requestReading<Result & { token?: string; label?: string }>(body, controller);
      setTok(r.reportId, r.token);   // 접근토큰 로컬 보관(비회원 리포트 IDOR 방어)
      setRes(r);
      const businessTopic = businessTopicOfFocus(r.focus?.id);
      if (!r.admin && businessTopic) gaEvent('business_report_view', { topic: businessTopic, cat });
      markResultSeen();   // 홈 화면 추가 권유는 결과를 본 사람에게만
      // 관리자는 서버가 레벨 2로 본문을 만들어 보낸다. 그 값을 그대로 받아야
      // 배지(자물쇠/열림)와 본문이 같은 기준으로 그려진다.
      setLevel(r.level ?? 0);
      // 보관함 기록 (이 기기 · 로그인 시 계정) + 저장된 사주/대상 서버 기록(best-effort)
      if(cat==='newyear')attachMonth(r.reportId);
      recordReport({ catalogVersion:r.catalogVersion,solo:r.solo,cat:isCatKey(cat)?cat:undefined, id: r.reportId, label: r.label || r.title, when: Date.now(), unlocked: false });
      setSavedResult(listVault().some(item => item.id === r.reportId));
      const signedIn = getScope() !== 'guest';
      if (!otherPerson && remember) {
        saveSelfProfile();
        if (signedIn) fetch('/api/charts', { method: 'POST', body: JSON.stringify({ kind: 'self', name: f.name, birth_date: f.birth, birth_time: f.timeMode === 'N' ? null : effTime, calendar: f.cal, is_leap: f.leap }) }).catch(() => {});
      }
      if (signedIn && f.legal) fetch('/api/charts', { method: 'POST', body: JSON.stringify({ kind: 'legal', name: f.company, birth_date: f.legal }) }).catch(() => {});
      if (signedIn) targets.forEach(t => fetch('/api/charts', { method: 'POST', body: JSON.stringify({ kind: t.kind, name: t.name, birth_date: t.date }) }).catch(() => {}));
      if (f.legal) saveLegalProfile();
    } catch (error) {
      setErr(error instanceof Error ? error.message : '결과를 불러오지 못했습니다. 입력 내용은 그대로입니다. 다시 시도해주세요.');
      focusField('rd-request-error');
    } finally { generating.current = false; reportRequest.current = null; setBusy(false); setProg(false); }
  }

  // 개별 상품(묶음 없음): 잠긴 섹션 → 그 섹션을 파는 카테고리 상품으로 리포트를 좁혀 다시 뽑는다.
  async function openProduct(catKey: string, productFocus = focusId) {
    if (busy) return;
    if(catKey==='daepyo' && !mode.stage) {setCat('daepyo');setFocusId(productFocus);setRes(null);setJourney(newJourney('direct','daepyo'));window.scrollTo(0,0);return;}
    setPurchased(false); setRecovery(false); setErr(''); setBusy(true);
    try {
      const tg = (k: RelKind) => targets.find(t => t.kind === k);
      const body = {
        name: f.name, birth: f.birth, time: f.timeMode === 'N' ? null : effTime,
        cal: f.cal, leap: f.leap, city: f.timeMode === 'Y' ? f.city || undefined : undefined, gender: f.gender || undefined,
        legal: f.legal || null, legalName: f.company || undefined,
        client: tg('client')?.date || null, clientName: tg('client')?.name, clientCore: isCoreClient(tg('client')?.name),
        partner: tg('partner')?.date || null, partnerName: tg('partner')?.name,
        ally: tg('ally')?.date || null, allyName: tg('ally')?.name,
        situation, worry: f.worry, cat: catKey, focusId: productFocus, ownerStage:catKey==='daepyo'?mode.stage:undefined, journey: journey ? { ...journey, cat: catKey } : newJourney('direct', catKey),
      };
      const resp = await fetch('/api/report', { method: 'POST', body: JSON.stringify(body) });
      if (!resp.ok) throw new Error();
      const r = await resp.json();
      setTok(r.reportId, r.token);   // 접근토큰 로컬 보관(비회원 리포트 IDOR 방어)
      setCat(catKey); setLevel(0); setRes(r);
      if(catKey==='newyear')attachMonth(r.reportId);
      recordReport({ catalogVersion:r.catalogVersion,solo:r.solo,cat:isCatKey(catKey)?catKey:undefined, id: r.reportId, label: r.label || r.title, when: Date.now(), unlocked: false });
      // (스크롤 점프 제거 — 잠긴 항목 클릭 시 화면이 위로 튀지 않도록 제자리 갱신)
      // 버튼에 "열기 · 9,900원" 이라고 적어놓고 누르면 리포트만 다시 뽑고 끝났다 — 결제하려면
      // 새로 생긴 버튼을 또 찾아 눌러야 했다(2026-09-10 60명 점검). 뽑은 그 자리에서 결제창을 연다.
      setModal(true);
    } catch { setErr('상품을 여는 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  // 연도(세운) 전환 — 대표·회사·발주처 궁합을 그 해 기준으로 다시 계산
  async function switchYear(y: number) {
    if (!res || busy) return;
    setBusy(true);
    try {
      const next=await readingForYear(res.reportId,y,tokParam(res.reportId, res.token),level);
      setRes(prev => prev?.reportId===next.reportId ? {...prev,...next}:prev);
    } finally { setBusy(false); }
  }
  // 이 리포트에서 낱개로 살 수 있는 상품(잠긴 섹션 소속) — 중복 제거
  const lockedProducts = useMemo(() => {
    if (!res) return [] as { key: string; name: string; hanja: string; price: number; lead: string }[];
    const seen = new Set<string>(); const out: any[] = [];
    res.sections.forEach(s => {
      if ((RANK[s.tier] ?? 2) > level) { const p = productOfMk(s.mk); if (p && !seen.has(p.key)) { seen.add(p.key); out.push(p); } }
    });
    return out;
  }, [res, level]);
  const anyLocked = !!res && res.sections.some(s => (RANK[s.tier] ?? 2) > level && !s.html);
  const lockedCount = res ? res.sections.filter(s2 => (RANK[s2.tier] ?? 2) > level).length : 0;
  useEffect(() => {
    if (!res) return;
    const first = (level>0 ? purchasedSection : firstReadingSection)(res.sections, res.focus);
    setExpanded(first >= 0 ? [first] : []);
    trackFunnel(res.journey, res.sections.some(s => !s.free && !!s.html) ? 'paid_open' : 'free_result', res.admin);
  }, [res, level]);
  usePurchaseNotice(purchased && !!res && !modal && level>0,'purchase-success');
  const toggleSec = (i: number) => setExpanded(ex => ex.includes(i) ? ex.filter(x => x !== i) : [...ex, i]);
  const readableSections = res?.sections.flatMap((section, i) =>
    section.html && (RANK[section.tier] ?? 2) <= level ? [{ index: i, title: section.t }] : [],
  ) ?? [];
  const preferredSection = res ? (level>0 ? purchasedSection : firstReadingSection)(res.sections, res.focus) : -1;
  const answer = firstAnswer(res?.purchasePreview, res?.focus);
  const firstReadable = readableSections.find(({ index }) => index === preferredSection) ?? readableSections[0];

  function goToSection(index: number) {
    if (index < 0) return;
    setExpanded((current) => current.includes(index) ? current : [...current, index]);
    requestAnimationFrame(() => {
      const header = document.getElementById(`report-heading-${index}`);
      header?.focus({ preventScroll: true });
      header?.scrollIntoView({ block: 'start', behavior: readingScroll() });
    });
  }
  const anyPass = !!res && res.sections.some(s => (s as any).passLock);   // 발주처 프리미엄 잠금 존재

  const passJourney=anyPass && res?.journey ? {id:res.journey.id,source:res.journey.source,cat:'baljuPass',edition:2 as const} : null;
  useEffect(()=>{trackFunnel(passJourney,'free_result',res?.admin);},[passJourney?.id,res?.admin]);
  usePaymentReturn(paying,setBusy,setRecovery);
  async function pay(chosen: 'taekil' | 'full' | 'baljuPass', differentSubject = false, strategyAmount?:number, gender?:'M'|'F') {
    if (!res || paying.current || recovery) return;
    paying.current = true; setErr(''); setBusy(true);
    let confirmed = false, leaving = false;
    try {
      const outcome = await startPurchase({ reportId:res.reportId,t:tokParam(res.reportId,res.token),sku: chosen, ...buyerBody(), differentSubject, strategyAmount, gender }, chosen==='baljuPass'?passJourney:res.journey, strategyAmount ?? (passMode ? PRICE_BALJU_PASS : unlockPrice));
      if (outcome === 'redirect') { leaving=true; return; }
      if (outcome === 'cancelled') { setErr('결제창을 닫았습니다. 무료 결과는 그대로 볼 수 있습니다.'); return; }
      confirmed = true;
      if (chosen === 'baljuPass') {
        if(passJourney)try{sessionStorage.setItem('nf:return:baljuPass',JSON.stringify(passJourney));}catch{}
        leaving=true; location.assign('/thanks?kind=pass&paid=1'); return;
      }
      const { ok, data: full } = await requestJSON('/api/report/paid?id=' + res.reportId + '&t=' + encodeURIComponent(tokParam(res.reportId, res.token)) + (res.selYear?'&year='+res.selYear:''));
      if (!ok || !(full.level >= (chosen === 'taekil' ? 1 : 2))) throw new PurchaseError(PURCHASE_PENDING, true);
      setRes({ ...res, ...full }); setLevel(full.level); setModal(false); setPurchased(true);
      recordReport({ catalogVersion:full.catalogVersion,solo:full.solo,cat:isCatKey(cat)?cat:undefined, id: res.reportId, label: res.title, when: Date.now(), unlocked: true });
    } catch (e) { setErr(e instanceof Error ? e.message : PURCHASE_PENDING); setRecovery(confirmed || (e instanceof PurchaseError && e.recover)); }
    finally { if (!leaving) { setBusy(false); paying.current = false; } }
  }
  const payPass = (different:boolean,amount?:number) => pay('baljuPass',different,amount);
  const agencyOffer = res && anyPass && (<section className="agency-offers no-print" aria-labelledby="agency-offers-title">
              <h3 id="agency-offers-title">발주처 상세 풀이 · 선택 구매</h3>
              {cat === 'balju' && catInfo && level < 2 && <p>한 곳만 볼지, 여러 발주처를 비교할지 선택하세요. 두 상품을 모두 살 필요는 없어요.</p>}
              {/* 대상 한 곳과 목록 전체를 보는 패스는 별도 상품이다. */}
              {cat === 'balju' && catInfo && level < 2 && (
                <PaidReadingPreview journey={res.journey} admin={res.admin} pillars={res.wonguk} cat="balju" busy={busy} onOpen={()=>{ setErr(''); setPassMode(false); setSku('full'); setModal(true); }} />
              )}
              <FunnelObserver journey={passJourney} event="preview_view" admin={res.admin}>
              <p>여러 곳을 비교한다면 패스 한 번으로 목록의 발주처 {CLIENTS.length}곳을 각각 선택해 상세 풀이를 볼 수 있어요.</p>
              <button type="button" data-visit-click="price_open" className={cat === 'balju' && catInfo && level < 2 ? 'cta sub' : 'cta'} onClick={() => { setErr(''); setPassMode(true); setModal(true); }}>
                발주처 프리미엄 패스 구매 확인
                <small>발주처 {CLIENTS.length}곳 상세 · 1회 결제 {won(PRICE_BALJU_PASS)}</small>
              </button>
              </FunnelObserver>
              <div className="ctaassure">구매자 성함과 휴대폰 번호로 다른 기기에서도 패스를 찾을 수 있어요.</div>
            </section>);

  const seg = (on: boolean) => 'seg-b' + (on ? ' on' : '');
  const by = bp.y, bm = bp.m, bd = bp.d;
  // 년/월/일 3분할 — 부분 선택을 상태에 누적하고, 셋이 다 차면 birth를 세팅한다.
  const setB = (part: { y?: number; m?: number; d?: number }) => {
    const next = updateBirthParts(bp, part, f.cal, f.leap);
    setBp(next.parts); set('birth', next.birth);
    setFieldErrors(e => ({ ...e, birth: '' }));
    setDateNotice(next.cleared ? '선택한 달에 맞게 태어난 날을 다시 골라주세요.' : '');
  };
  function changeNumericBirth(value: string) {
    const { digits, date } = readNumericBirth(value);
    const [y = 0, m = 0, d = 0] = date ? date.split('-').map(Number) : [];
    setBirthDraft(date ? null : digits);
    setBp({ y, m, d });
    set('birth', date);
    setFieldErrors((errors) => ({ ...errors, birth: '' }));
    setDateNotice('');
  }
  function switchBirthMode() {
    if (!pickBirth) {
      const y = by || (birthDraft && birthDraft.length >= 4 ? Number(birthDraft.slice(0, 4)) : 0);
      const m = bm || (birthDraft && birthDraft.length >= 6 ? Number(birthDraft.slice(4, 6)) : 0);
      const next = updateBirthParts({ y: y >= 1900 && y <= 2100 ? y : 0, m: m >= 1 && m <= 12 ? m : 0, d: bd }, {}, f.cal, f.leap);
      setBp(next.parts);
      set('birth', next.birth);
      setBirthDraft(null);
    } else if (!f.birth && by) {
      setBirthDraft(`${by}${bm ? String(bm).padStart(2, '0') : ''}`);
    }
    setFieldErrors((errors) => ({ ...errors, birth: '' }));
    setDateNotice('');
    setPickBirth(!pickBirth);
  }
  const setCalendar = (cal: 'solar' | 'lunar', leap: boolean) => {
    if (!pickBirth) {
      setF(s => ({ ...s, cal, leap }));
      setFieldErrors(e => ({ ...e, birth: '' }));
      return;
    }
    const next = updateBirthParts(bp, {}, cal, leap);
    setBp(next.parts); setF(s => ({ ...s, cal, leap, birth: next.birth }));
    setFieldErrors(e => ({ ...e, birth: '' }));
    setDateNotice(next.cleared ? '달력 기준이 바뀌었습니다. 태어난 날을 다시 골라주세요.' : '');
  };
  const birthDays = birthMonthDays(by, bm, f.cal, f.leap);
  const dateError = fieldErrors.birth || (pickBirth && by && bm && !birthDays ? '선택한 월은 윤달이 아닙니다. 평달·윤달과 월을 확인해주세요.' : '');
  const editInput = () => { setBuyer({ name: '', phone: '', agree: false }); setConsent(false); const next = newJourney(journey?.source ?? 'direct', cat); setJourney(next); trackFunnel(next, 'input_view'); setPurchased(false); setRecovery(false); setRes(null); setLevel(0); setConfirm(false); setErr(''); focusField('rd-name'); };
  const editReviewField = (id: string) => {
    setConfirm(false);
    if (id !== 'rd-name') setShowSavedBirth(false);
    if (id === 'rd-time-options') setMore(true);
    focusField(id);
  };

  if (res && (level >= 2 || (level >= 1 && cat === 'sajeong') || (cat === 'balju' && res.sections.some(s=>s.mk==='處' && s.passLock===false))) && !res.sections.some(s=>s.passLock)) {
    return <PaidBook data={res} cat={cat} level={level} busy={busy} switchYear={switchYear}
      justPaid={purchased} noticeId="purchase-success" />;
  }

  return (
    <div className="app reading-page">
      <header className="u-top">
        <Link href="/" className="u-back" aria-label="홈으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></Link>
        <h1>{catInfo ? catInfo.name : '사주 보기'}</h1>
      </header>
      <main className="wrap" id="main-content" tabIndex={-1}>
        {level === 0 && <ol className="rd-steps" aria-label="무료 풀이 진행 순서">
          {['정보 입력', '내용 확인', '무료 결과'].map((label, i) => <li key={label} aria-current={(res ? 2 : confirm || prog ? 1 : 0) === i ? 'step' : undefined}>{(res ? 2 : confirm || prog ? 1 : 0) === i ? <TigerGlyph /> : (res ? 2 : confirm || prog ? 1 : 0) > i ? <LuckyCoin /> : <span>{i + 1}</span>}{label}</li>)}
        </ol>}
        {purchased && res && <section className="purchase-notice no-print" id="purchase-success" tabIndex={-1} aria-labelledby="success-title">
          <TigerScene mood="celebrate" />
          <h2 id="success-title">{catInfo?.name ?? '상세 풀이'} 구매 완료</h2>
          <p>{f.name} · {displayBirth(f.birth, f.cal, f.leap)}</p>
          {firstReadable && <p>먼저 읽을 풀이 <strong>{firstReadable.title}</strong></p>}
          <div className="purchase-actions">
            <button type="button" onClick={()=>goToSection(preferredSection)}>구매한 상세 풀이 읽기</button>
            <Link href="/vault">내 사주 보관함</Link>
          </div>
          <p>다른 기기에서는 <Link href="/find">구매 기록 찾기</Link>에 결제할 때 쓴 이름과 번호를 입력하세요.</p>
          <button type="button" className="checkout-back" data-visit-click="edit_input" onClick={editInput}>다른 정보로 새 풀이 시작</button>
        </section>}
        {err && !modal && <div id="rd-request-error" className="errbox" role="alert" tabIndex={-1}>{err}</div>}
        {!res && !confirm && !prog && (<>
        {cat==='strategy'&&<section className="rd-range">
          <h2>누구의 풀이가 필요한가요?</h2>
          <div className="seg" role="group" aria-label="세트 선택">{[true,false].map(one=><button key={String(one)} type="button" className={seg(soloMode===one)} aria-pressed={soloMode===one} onClick={()=>{
            setSolo(one);setErr('');if(one)setTargets([]);
            const url=new URL(location.href);if(one)url.searchParams.set('solo','1');else url.searchParams.delete('solo');history.replaceState(history.state,'',url);
          }}>{one?'대표 1인':'동업자 포함'} · {won(offerFor({cat,solo:one})!.price)}</button>)}</div>
          <p>{catInfo?.lead}</p>
          {soloMode && <p>표시된 가격은 차감 전 금액입니다. 같은 대표의 출생 정보로 풀이하면 기존 구매액을 확인해요. 다른 기기에서 샀다면 먼저 <Link href="/find">구매 기록을 복원해 주세요.</Link></p>}
        </section>}
        {cat==='daepyo' && mode.picker()}
        {cat==='daepyo' && !focusId && <label className="rd-concern">
          먼저 풀고 싶은 고민
          <select value={concern??''} onChange={e=>setConcern(e.target.value as OwnerConcern || undefined)}>
            <option value="">대표 사주 전체부터 볼게요</option>
            {ownerConcerns.map(({id})=><option key={id} value={id}>{concernQuestion(id,mode.stage)}</option>)}
          </select>
        </label>}
        {/* 0. 컨셉 훅: 카테고리별 몰입 배너 */}
        {entrySource && !entryPrompt && <div className="rd-hook"><ReadingArt category={cat} /><b>{entrySource === 'ceo' ? '대표로서 내 강점과 일을 나누는 방식' : '내 강점을 살리고, 조심할 점을 이해하는 방법'}</b><span>{entrySource === 'home' ? '기본 사주' : entrySource === 'sajang' ? '‘나의 대표 유형’' : '닮은 CEO'}에서 입력한 정보를 가져왔습니다. 기본 성향과 풀이 한 대목까지 결제 없이 읽을 수 있습니다.</span></div>}
        {entryPrompt && <div className="rd-hook"><ReadingArt category={cat} /><b>{entryPrompt}</b><span>{startsBidCheck
          ? '생년월일로 이번 입찰에서 먼저 살필 한 가지와 오늘부터 7일 흐름을 무료로 봅니다. 태어난 시간을 몰라도 괜찮습니다.'
          : showSavedBirth ? '생년월일을 가져왔어요. 리포트에 쓸 성함을 확인해 주세요. 기본 풀이는 결제 없이 읽을 수 있어요.'
          : `${entrySource === 'home' ? '기본 사주' : entrySource === 'ceo' ? '닮은 사업가' : focusId?.startsWith('card-') ? '대표 사주' : focusId === CEO_ROLE_FOCUS ? '닮은 CEO' : '대표님 사업운 한 장'}에서 이어 온 질문입니다. 입력 후 기본 풀이를 먼저 읽어보세요.`}</span></div>}
        {!soloMode && !entrySource && !entryPrompt && cat && HOOK[cat] && (
          <div className="rd-hook"><ReadingArt category={cat} />
            <b>{HOOK[cat].t}</b>
            <span>{HOOK[cat].d}</span>
          </div>
        )}
        {catInfo && isCatKey(cat) && <details className="rd-range">
          <summary>기본 풀이 무료 · 상세 {won(catInfo.price)} 선택 구매</summary>
          <p>{soloMode?catInfo.gives.join(' · '):purchaseGuide[cat].benefit}</p>
          <p>먼저 무료 결과를 읽고 결정하세요. 카드 결제 후 같은 리포트에 상세 풀이가 추가됩니다.</p>
        </details>}
        {cat === 'bigyo' && bigyo && (
          <div className="rd-hook rd-cands">
            <b>{BIGYO_LABEL[bigyo.purpose]} 후보 {bigyo.cands.length}개</b>
            <span>{bigyo.cands.map(d => { const [y, m, dd] = d.split('-').map(Number); return `${y !== new Date().getFullYear() ? y + '년 ' : ''}${m}월 ${dd}일`; }).join(' · ')}</span>
            <Link href={'/taekil/' + encodeURIComponent(bigyo.purpose) + '#bigyo'}
              onClick={() => saveDateShortlist(bigyo.purpose, bigyo.cands)}>날짜 다시 고르기</Link>
          </div>
        )}
        {mounted && !cat && (
          <div className="rd-hook"><ReadingArt category={cat} />
            <b>성함과 생년월일을 입력해주세요</b>
            <span>무료 풀이를 먼저 확인합니다. 태어난 시간을 몰라도 시작할 수 있습니다.</span>
          </div>
        )}
        {/* 0-2. 사업운 캘린더: 기간 선택(이달/연간 한 경로) */}
        {ui.calToggle && (
          <div className="card">
            <div className="st"><span className="l"><span className="b" />기간 선택</span><span className="opt">이달 · 연간</span></div>
            <div className="perntog">
              <button type="button" aria-pressed={cat === 'calendar'} className={cat === 'calendar' ? 'on' : ''} onClick={() => setCat('calendar')}>
                <b>이달</b><em>오늘부터 30일</em>
              </button>
              <button type="button" aria-pressed={cat === 'calendar_year'} className={cat === 'calendar_year' ? 'on' : ''} onClick={() => setCat('calendar_year')}>
                <b>연간</b><em>이달부터 12개월</em>
              </button>
            </div>
          </div>
        )}
        {/* 2. 대표님 정보 */}
        <div className="card">
          <div className="st"><span className="l"><span className="b" />기본 정보</span><span className="opt">필수</span></div>
          <SavedBirth skip={otherPerson || showSavedBirth || !!f.birth || !!birthDraft || !!bp.y}
            onNew={() => focusField('rd-name')}
            onUse={p => {
              loadSelf({ ...p, name: f.name.trim() || p.name, timeMode: p.time ? 'Y' : 'N' });
              setShowSavedBirth(true); setErr(''); setFieldErrors({});
              focusField('rd-name');
            }} />
          {!otherPerson && !showSavedBirth && multipleProfiles && (
            <button type="button" className="pickbtn" onClick={() => setPicker({ open: true, kind: 'self' })}>
              <span className="pktx"><b>다른 저장 정보 선택</b><em>{f.birth ? '아래 정보가 본인 정보인지 확인해주세요.' : '이전에 입력한 정보를 선택할 수 있습니다.'}</em></span>
              <span className="pkgo">›</span>
            </button>
          )}
          {/* 성함은 필수(2026-10-22). 리포트 제목과 보관함 목록이 성함으로 갈린다 — 비면 '대표님' 리포트가 줄줄이 쌓였다. */}
          <label htmlFor="rd-name" className="rd-namel">성함</label>
          <input id="rd-name" disabled={!mounted} className="rd-name" value={f.name} maxLength={12} required aria-required="true" autoComplete="name" aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? 'rd-name-error' : 'rd-name-help'}
            placeholder="예) 홍길동" onKeyDown={e => {
              if (showSavedBirth && e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); }
            }} onChange={e => { set('name', e.target.value); setFieldErrors(x => ({ ...x, name: '' })); }} />
          {fieldErrors.name ? <p id="rd-name-error" className="rd-field-error" role="alert">{fieldErrors.name}</p> : <p id="rd-name-help" className="rd-help">리포트와 보관함에 표시할 이름입니다.</p>}
          {showSavedBirth && <div className="rd-carry">
            <strong>{otherPerson ? '대표님 생년월일' : '선택한 생년월일'}</strong>
            <p>{displayBirth(f.birth, f.cal, f.leap)}</p>
            <p>{[effTime || '태어난 시간 미입력', f.timeMode === 'Y' && f.city, f.gender === 'M' ? '남' : f.gender === 'F' ? '여' : ''].filter(Boolean).join(' · ')}</p>
            <button type="button" onClick={() => {
              setShowSavedBirth(false); setMore(true);
              focusField(pickBirth ? 'rd-year' : 'rd-birth-digits');
            }}>생일 수정 · 시간과 출생지 등 추가</button>
          </div>}
          <div hidden={showSavedBirth}>
          <div className="rd-birth-heading">
            {pickBirth ? <span id="rd-birth-label" className="rd-namel">생년월일</span> : <label htmlFor="rd-birth-digits" className="rd-namel">생년월일</label>}
            <button type="button" onClick={switchBirthMode}>{pickBirth ? '숫자로 입력' : '연월일 골라서 입력'}</button>
          </div>
          <div className="rd-cal" role="group" aria-label="달력">
            <button type="button" className={f.cal === 'solar' ? 'on' : ''} aria-pressed={f.cal === 'solar'} onClick={() => setCalendar('solar', false)}>양력</button>
            <button type="button" className={f.cal === 'lunar' ? 'on' : ''} aria-pressed={f.cal === 'lunar'} onClick={() => setCalendar('lunar', f.leap)}>음력</button>
            {f.cal === 'lunar' && (<>
              <span className="rd-sep" aria-hidden="true" />
              <button type="button" className={!f.leap ? 'on' : ''} aria-pressed={!f.leap} onClick={() => setCalendar('lunar', false)}>평달</button>
              <button type="button" className={f.leap ? 'on' : ''} aria-pressed={f.leap} onClick={() => setCalendar('lunar', true)}>윤달</button>
            </>)}
          </div>
          <p id="rd-calendar-help" className="rd-help">{f.cal === 'lunar' ? '음력 생일 그대로 입력해주세요. 윤달에 태어났다고 확인한 경우에만 ‘윤달’을 선택하세요.' : '음력으로 알고 있다면 먼저 ‘음력’을 선택하세요.'}</p>
          {!pickBirth ? <input id="rd-birth-digits" disabled={!mounted} className="rd-birth-digits" type="text" inputMode="numeric" autoComplete="bday" required
            placeholder="예시 19900315" value={birthDraft ?? (f.birth || '').replace(/-/g, '')} aria-invalid={!!dateError}
            aria-describedby={dateError ? 'rd-birth-error' : 'rd-calendar-help'}
            onChange={event => changeNumericBirth(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void submit(); } }} /> :
          <div className="bdate" role="group" aria-labelledby="rd-birth-label">
            <select id="rd-year" required aria-label="태어난 해" aria-invalid={!!dateError} aria-describedby={dateError ? 'rd-birth-error' : 'rd-calendar-help'} value={by || ''} onChange={e => setB({ y: +e.target.value })}><option value="" disabled>년도</option>{by && !YEARS.includes(by) ? <option value={by}>{by}년</option> : null}{YEARS.map(y => <option key={y} value={y}>{y}년</option>)}</select>
            <select id="rd-month" required aria-label="태어난 달" aria-invalid={!!dateError} aria-describedby={dateError ? 'rd-birth-error' : 'rd-calendar-help'} value={bm || ''} onChange={e => setB({ m: +e.target.value })}><option value="" disabled>월</option>{MONTHS.map(m => <option key={m} value={m}>{m}월</option>)}</select>
            <select id="rd-day" required aria-label="태어난 날" aria-invalid={!!dateError} aria-describedby={dateError ? 'rd-birth-error' : 'rd-calendar-help'} value={bd || ''} onChange={e => setB({ d: +e.target.value })}><option value="" disabled>일</option>{Array.from({ length: birthDays }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}일</option>)}</select>
          </div>}
          {dateError && <p id="rd-birth-error" className="rd-field-error" role="alert">{dateError}</p>}
          {dateNotice && !dateError && <p className="rd-help" role="status">{dateNotice}</p>}
          <button type="button" className="rd-more" aria-expanded={more} onClick={() => setMore(v => !v)}>
            {(cat==='decade'?'시간·출생지':'시간·출생지·성별')+(more?' 접기':' 추가')}<span>선택</span>
          </button>
          {!more && <p className="rd-help">{f.timeMode === 'N' ? '시간을 모르면 추가하지 않고 다음으로 넘어가세요.' : `태어난 시간: ${effTime || '선택 필요'}`}</p>}
          {more && (<div className="rd-fold">
          <label>태어난 시간</label>
          <div id="rd-time-options" className="seg" role="group" aria-label="태어난 시간 입력 방법" tabIndex={-1} aria-describedby={fieldErrors.time ? 'rd-time-error' : undefined}>
            <button className={seg(f.timeMode === 'Y')} aria-pressed={f.timeMode === 'Y'} onClick={() => { set('timeMode', 'Y'); setFieldErrors(e => ({ ...e, time: '' })); }}>정확히 알아요</button>
            <button className={seg(f.timeMode === 'grid')} aria-pressed={f.timeMode === 'grid'} onClick={() => { set('timeMode', 'grid'); setFieldErrors(e => ({ ...e, time: '' })); }}>대략 알아요</button>
            <button className={seg(f.timeMode === 'N')} aria-pressed={f.timeMode === 'N'} onClick={() => { set('timeMode', 'N'); setFieldErrors(e => ({ ...e, time: '' })); }}>모름</button>
          </div>
          {fieldErrors.time && <p id="rd-time-error" className="rd-field-error" role="alert">{fieldErrors.time}</p>}
          {f.timeMode === 'N' && <div className="tsnote">생년월일만으로 풀이합니다. 시간에 따라 달라지는 해석은 제외합니다.</div>}
          {f.timeMode === 'Y' && (
            <div>
              <input type="time" aria-label="태어난 시각" aria-invalid={!!fieldErrors.time} value={f.time} onChange={e => { set('time', e.target.value); setFieldErrors(x => ({ ...x, time: '' })); }} style={{ marginTop: 8 }} />
              <div className="tsnote">오전·오후를 확인해주세요. 한국 출생 기준으로 시간을 보정합니다.</div>
            </div>
          )}
          {f.timeMode === 'grid' && (
            <div className="sijin">
              {SIJIN.map(([nm, rng], i) => (
                <button type="button" key={i} className={'sj' + (f.sijin === i ? ' on' : '')} aria-pressed={f.sijin === i} onClick={() => { set('sijin', i); setFieldErrors(x => ({ ...x, time: '' })); }}><b>{nm}</b><span>{rng}</span></button>
              ))}
            </div>
          )}
          {f.timeMode === 'Y' && <BirthCity city={f.city} onChange={value => set('city', value)} />}
          {cat!=='decade' && <><label>성별 <span className="opt">{cat === 'daepyo' ? '(선택 · 개인 대운 계산)' : '(선택)'}</span></label>
          <div className="seg">
            <button type="button" aria-pressed={f.gender === 'M'} className={seg(f.gender === 'M')} onClick={() => set('gender', f.gender === 'M' ? '' : 'M')}>남</button>
            <button type="button" aria-pressed={f.gender === 'F'} className={seg(f.gender === 'F')} onClick={() => set('gender', f.gender === 'F' ? '' : 'F')}>여</button>
          </div></>}
          </div>)}
          </div>
          {isCatKey(cat) && f.cal==='lunar' && <NewYearLunar birth={f.birth} leap={f.leap} choose={birth=>{
            const [y,m,d]=birth.split('-').map(Number);
            setF(s=>({...s,birth,cal:'solar',leap:false}));
            setBp({y,m,d}); setBirthDraft(null); setErr(''); setFieldErrors(e=>({...e,birth:''}));
            setDateNotice('양력 생일로 바꿨어요.');
          }}/>}
          {ui.requires==='gender' && <>
            <label id="rd-gender-caption">성별 · 대운 계산에 필요합니다</label>
            <div id="rd-required-gender" className="seg" tabIndex={-1} role="group" aria-labelledby="rd-gender-caption" aria-describedby={fieldErrors.gender?'rd-gender-error':undefined}>
              {(['M','F'] as const).map(value=><button key={value} type="button" className={seg(f.gender===value)}
                aria-pressed={f.gender===value} onClick={()=>{set('gender',value);setFieldErrors(x=>({...x,gender:''}));}}>{value==='M'?'남성':'여성'}</button>)}
            </div>
            {fieldErrors.gender && <p id="rd-gender-error" className="rd-field-error" role="alert">{fieldErrors.gender}</p>}
          </>}

          {/* 실시간 만세력 미리보기: 생년월일이 들어온 뒤에만 */}
          {chart && <details className="prevbox rd-preview">
            <summary>입력한 생년월일의 사주 미리보기 <span>선택</span></summary>
            {chart ? (
              <div>
                <div className="msg4">
                  {pill('년', chart.yGan, chart.yZhi)}
                  {pill('월', chart.mGan, chart.mZhi)}
                  {pill('일', chart.dGan, chart.dZhi, true)}
                  {chart.hGan !== null ? pill('시', chart.hGan, chart.hZhi!)
                    : <div className="pilc"><div className="lb">시</div><div className="g pgray">?</div><div className="z pgray">?</div><div className="sb">모름</div></div>}
                </div>
                <div className="sipline">일간 <b style={{ color: 'var(--navy)' }}>{GAN[chart.dGan]}({EL[chart.dayMasterEl]})</b> · 강한 십성 <b style={{ color: 'var(--red)' }}>{SIP[dom]}</b></div>
              </div>
            ) : null}
          </details>}
        </div>

        {/* 상황 (사정률·통합에서만): 고르지 않아도 뽑힌다. 생년월일 아래로 내렸다. */}
        {ui.situation && (<details className="card rd-optional">
          <summary>입찰 상황 추가 <span>선택</span></summary>
          <p className="rd-help">고르지 않아도 무료 결과를 볼 수 있습니다.</p>
          <div className="chips">
            {BID_TYPES.map(t => <button key={t} aria-pressed={f.bidType === t} className={'chip2' + (f.bidType === t ? ' on' : '')} onClick={() => set('bidType', f.bidType === t ? '' : t)}>{t}</button>)}
          </div>
          {f.bidType && (<div className="reveal">
          <div className="qh">지금 상황은? <span className="opt">(고르면 리포트에 반영됩니다)</span></div>
          <div className="chips">
            {BID_CONDITIONS.map(t => <button key={t} aria-pressed={f.condition === t} className={'chip2' + (f.condition === t ? ' on' : '')} onClick={() => set('condition', f.condition === t ? '' : t)}>{t}</button>)}
          </div>
          <label style={{ marginTop: 14 }}>지금 가장 고민되는 결정 <span className="opt">(선택)</span></label>
          <textarea value={f.worry} maxLength={200} onChange={e => set('worry', e.target.value)} placeholder="예) 이번 도로공사 큰 건, 넣을지 말지 고민입니다" />
          </div>)}
        </details>)}
        {cat === 'sajeong' && <details className="card rd-optional"><summary>무료·유료 범위 확인</summary><TaekilAccess bidCheck={startsBidCheck} /></details>}


        {cat !== 'sajeong' && catInfo && catInfo.gives?.length > 0 && (
          <details className="card rd-optional rd-extra">
            <summary>유료 상세 구성 · {won(catInfo.price)}</summary>
            <p className="note">{catInfo.name} · 선택 구매 · 한 번만 결제해요.</p>
            <ul className="gives">
              {catInfo.gives.map((g: string) => <li key={g}>{g}</li>)}
            </ul>
          </details>
        )}
        {/* 3. 회사 정보 */}
        <div id="cocard" className="card reveal" style={{ display: (f.birth && ui.legal !== 'hidden') ? undefined : 'none' }}>
          <div className="st"><span className="l"><span className="b" />회사 정보</span><span className={'chip ' + (ui.legal === 'required' ? 'paid' : 'free')}>{ui.legal === 'required' ? '필수' : '회사 사주'}</span></div>
          <button type="button" className="pickbtn" onClick={() => setPicker({ open: true, kind: 'legal' })}>
            <span className="pktx"><b>{f.legal ? `${f.company || '회사'} · ${yr2(f.legal)}` : '저장된 법인 선택 · 새로 추가'}</b><em>업체 목록에서 고르거나 새로 추가</em></span>
            <span className="pkgo">›</span>
          </button>
          <label>회사명 <span className="opt">(선택)</span></label>
          <input value={f.company} maxLength={20} aria-label="회사명" placeholder="예) 대한건설(주)" onChange={e => set('company', e.target.value)} />
          <label>법인 설립일 {ui.legal === 'required' ? <span className="opt" style={{ color: 'var(--red)' }}>· 대운·세운 계산의 기준</span> : <span className="opt">· 법인 운세 + 통합 택일</span>}</label>
          <DateSelect value={f.legal} onChange={v => set('legal', v)} yearFrom={1945} yearTo={currentYear} />
          <div className="note">{ui.legal === 'required' ? '※ 회사 대운은 법인 설립일을 기준으로 연도별 큰 흐름(세운)을 산출합니다. 사업자등록증의 「개업연월일」을 넣어주세요.' : '※ 회사 설립일을 넣으면 대표+법인 통합으로 택일과 회사 운세가 더 정교해집니다.'}</div>
        </div>

        {/* 4. 관계·궁합 */}
        {ui.baljuCard && (() => {
          const t = targets.find(x => x.kind === 'client');
          return (
            <div className="card reveal">
              <div className="st"><span className="l"><span className="b" />발주처 선택</span><span className="opt">궁합 대상</span></div>
              {t ? (
                <div className="baljusel">
                  <div className="bjinfo"><b>{t.name} {isCoreClient(t.name) && <span className="corelock">핵심</span>}</b><span>{t.date.slice(0, 4)} 설립 · 대표님과의 궁합</span></div>
                  <button type="button" className="bjchg" onClick={() => setClientPick(true)}>다른 발주처 ›</button>
                </div>
              ) : (
                <button type="button" id="baljupick" className="baljupick" onClick={() => setClientPick(true)}>
                  <span className="bptx"><b>발주처를 먼저 고르세요</b><em>{CLIENTS.length}곳 중에서 검색해 고르면 이 자리에 들어옵니다</em></span>
                  <span className="bpgo">고르기 ›</span>
                </button>
              )}
            </div>
          );
        })()}
        <div id="relcard" className="card reveal" style={{ display: (f.birth && ui.relation.length > 0) ? undefined : 'none' }}>
          <div className="st"><span className="l"><span className="b" />관계·궁합</span><span className="opt">{ui.requires === 'partnerOrAlly' || ui.requires === 'client' ? '필수' : '선택'}</span></div>
          <div className="pkgrid">
            {REL_KINDS.filter(k => ui.relation.includes(k.key as any)).map(k => (
              <button key={k.key} type="button" className="pickbtn" onClick={() => setPicker({ open: true, kind: k.key })}>
                <span className="pktx"><b>{k.label} 선택 · 추가</b><em>{k.sub} 기준 · 목록에서 고르거나 새로 추가</em></span>
                <span className="pkgo">›</span>
              </button>
            ))}
          </div>

          {targets.length > 0 && (
            <div style={{ marginTop: 12 }}>
              {targets.map(t => (
                <div key={t.kind} className="sumrow">
                  <span className="k">{kindLabel(t.kind)}</span>
                  <span className="v">{t.name} · {t.date} <button type="button" aria-label={kindLabel(t.kind)+' 삭제'} onClick={() => removeTarget(t.kind)} style={{color:'var(--red)',minWidth:44,minHeight:44}}>✕</button></span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="note" style={{ textAlign: 'center' }}>{isDeep(cat)||cat==='decade'||cat==='newyear'||cat==='daepyo'?'전통 명리 참고 풀이입니다. 실제 수익이나 계약 성사를 예측하지 않습니다.':'※ 재미로 보는 명리 기반 참고 정보. 투찰금액 산정 근거로 사용 불가.'}</div>
        {/* 아래 결제 막대(rd-bar, 고정) 높이만큼 비워 둔다. 바깥 .shell 여백은 화면 폭에 따라 안 먹었다. */}
        <div className="rd-spacer" aria-hidden="true" />
        </>)}

        {confirm && !prog && <section className="card rd-review" aria-labelledby="rd-review-title">
          <h2 id="rd-review-title" tabIndex={-1}>이 정보로 무료 풀이를 볼까요?</h2>
          <p className="rd-help">특히 양력·음력과 생년월일이 맞는지 확인해주세요.</p>
          <dl className="rd-summary">
            {cat==='daepyo' && !focusId && concern && <div><dt>첫 질문</dt><dd>{concernQuestion(concern,mode.stage)}</dd></div>}
            {cat==='daepyo' && mode.stage && <div><dt>사업 상황</dt><dd>{stageNames[mode.stage]}</dd></div>}
            {entryPrompt && <div><dt>이어서 볼 질문</dt><dd>{entryPrompt}</dd></div>}
            <div><dt>성함</dt><dd>{f.name}</dd></div>
            <div><dt>생년월일</dt><dd className="rd-summary-editable">
              <span>{displayBirth(f.birth, f.cal, f.leap)}</span>
              <button type="button" aria-label="생년월일 수정" onClick={() => editReviewField(pickBirth ? 'rd-year' : 'rd-birth-digits')}>수정</button>
            </dd></div>
            <div><dt>태어난 시간</dt><dd className="rd-summary-editable">
              <span>{f.timeMode === 'Y' ? f.time : f.timeMode === 'grid' && f.sijin >= 0 ? `${SIJIN[f.sijin][0]} (${SIJIN[f.sijin][1]})` : '모름 · 생년월일만으로 풀이'}</span>
              <button type="button" aria-label="태어난 시간 수정" onClick={() => editReviewField('rd-time-options')}>수정</button>
            </dd></div>
            {f.timeMode === 'Y' && f.city && <div><dt>출생지</dt><dd>{f.city}</dd></div>}
            {f.gender && <div><dt>성별</dt><dd>{f.gender === 'M' ? '남' : '여'}</dd></div>}
            {situation && <div><dt>입찰 상황</dt><dd>{situation}</dd></div>}
            {f.legal && <div><dt>{f.company || '회사 설립일'}</dt><dd>{f.legal}</dd></div>}
            {targets.map(t => <div key={t.kind}><dt>{kindLabel(t.kind)}</dt><dd>{t.name} · {t.date} · 양력 기준</dd></div>)}
          </dl>
          {!otherPerson && <>
            <RememberChoice checked={remember} change={setRemember} />
            <p className="rd-help">생일 저장 여부와 관계없이 결과는 내 사주 보관함에 남아요. <a href="/manse#saved" target="_blank" rel="noopener noreferrer">저장 정보 관리 (새 창)</a></p>
          </>}
          <p className="rd-review-note">{cat === 'sajeong' ? '오늘의 해석과 7일 흐름을 무료로 확인합니다.' : '기본 풀이를 무료로 확인합니다.'}<br />이 단계에서는 결제하지 않습니다.</p>
          <div className="rd-review-actions">
            <button type="button" onClick={() => editReviewField('rd-name')}>입력 내용 수정</button>
            <button type="button" data-visit-click="run_free" className="primary" onClick={run} disabled={busy}>무료 결과 확인하기 →</button>
          </div>
        </section>}
        {prog && <section className="card rd-progress" aria-busy="true" aria-labelledby="rd-progress-title">
          <h2 id="rd-progress-title" tabIndex={-1}>무료 풀이를 준비하고 있어요</h2>
          <TigerLoader label="명식과 사업 흐름을 살펴보고 있어요" />
          <p className="rd-help">연결 상태에 따라 잠시 걸릴 수 있습니다.</p>
        </section>}
        {res && level===0 && hasBasicReading(cat) && <BasicReading cat={cat} data={res} switchYear={switchYear} bidCheck={startsBidCheck}
          agency={cat==='balju'&&anyPass ? agencyOffer : undefined}
          subject={f.name+' · '+displayBirth(f.birth,f.cal,f.leap)} onEdit={editInput} other={otherPerson}
          onOpen={()=>{if (!recovery) setErr('');setModal(true);}} busy={busy}/>}
        {res && !(level===0 && hasBasicReading(cat)) && !purchased && <section className="rd-result-intro" aria-labelledby="rd-result-title">
          <h2 id="rd-result-title" tabIndex={-1}>{level > 0 ? '상세 풀이 결과' : '무료 풀이 결과'}</h2>
          <p>{f.name} · {displayBirth(f.birth, f.cal, f.leap)}</p>
          {level===0 && !answer && isCatKey(cat) && <ReadingOpening cat={cat} pillars={res.wonguk}/>}
          {answer && <OwnerAnswer preview={answer} focus={res.focus} />}
          {!answer && firstReadable && <p className="rd-result-first">먼저 읽을 풀이 <strong>{firstReadable.title}</strong></p>}
          {level > 0 && <p className="rd-help">새로 입력하면 별도 리포트가 만들어집니다. 구매한 풀이는 보관함에서 다시 열 수 있어요.</p>}
          <div className="rd-result-actions no-print">
            {firstReadable && <button type="button" className="rd-result-primary" onClick={() => goToSection(firstReadable.index)}>{level>0 ? '구매한 풀이 읽기' : answer ? '무료 본문 읽기' : '첫 풀이 읽기'}</button>}
            <button type="button" data-visit-click="edit_input" onClick={editInput}>{level > 0 ? '새 풀이 시작' : '입력 내용 수정'}</button>
            <Link href="/vault">내 사주 보관함</Link>
          </div>
          <p className="rd-help">{savedResult ? '이 기기의 보관함에 저장했습니다.' : '결과 링크를 복사해 두면 다시 열어볼 수 있습니다.'}</p>
        </section>}
        {res && !(level===0 && hasBasicReading(cat)) && (
          <div id="rep" className="rcols" style={{ marginTop: 6 }}>
            {(res.months || res.sections.some(s=>!!s.html && (s.mk==="伴役" || s.mk==="年一"))) && <OwnerShortcuts sections={res.sections} setExpanded={setExpanded} />}
            {res.months && <DecisionCalendar key={res.reportId} months={res.months} focus={res.focus?.id} />}
            <div className="rleft">
            {/* 결론(오늘 넣어도 되나)을 맨 앞으로, 명리 원국은 그 아래로 */}
            {res.hero && (
              <div className="rhero">
      <ReadingArt category={cat} />
                <div className="hl" dangerouslySetInnerHTML={{ __html: res.hero.headline }} />
                <div className={'num' + (res.hero.big && (res.hero.big as any).length > 2 ? ' numtx' : '')} style={{ color: res.hero.up ? 'var(--krds-color-light-primary-60)' : 'var(--krds-color-light-primary-60)' }}>{res.hero.big ?? res.hero.score}<span style={{ fontSize: 'var(--krds-pc-font-size-heading-medium)' }}>{res.hero.unit ?? '점'}</span></div>
                <div className="lab">{res.hero.label}</div>
                <div className="sub2">{res.hero.sub}</div>
              </div>
            )}
            {res.wonguk && res.wonguk.length > 0 && <WonGuk p={res.wonguk} />}
            <OwnerRhythm rhythm={res.rhythm} focus={res.focus?.id} />
            </div>
            <div className="rright">
            <ReadingFocus focus={answer ? null : res.focus} onRead={() => goToSection(firstReadable?.index ?? -1)} />
            {/* 관리자는 결제 없이 전부 열려 보인다. 그걸 안 적어두면 손님 화면이 이런 줄 알고
                유료 게이팅이 고장 난 걸 멀쩡한 걸로 착각하게 된다. */}
            {res.admin && (
              <div className="adminview no-print">
                관리자 열람 중: 손님에게는 잠겨 보입니다. 실제 화면은 시크릿 창에서 확인하는 편이 낫습니다.
              </div>
            )}
            <h2 className="rephd">{res.title}</h2>
            {res.sections.some(sec => sec.mk === '率') && <TaekilAccess unlocked={level >= 1} bidCheck={bidCheck} />}
            <div className="rd-share-actions no-print" role="group" aria-label="결과 보관과 공유">
              <InviteShare invite={res.invite} other={otherPerson} place="reading" compact/>
              {res.hero && <a className="topshare" href={`/api/og/card?score=${encodeURIComponent(String(res.hero.big ?? res.hero.score))}&unit=${encodeURIComponent(res.hero.unit ?? '점')}&type=${encodeURIComponent(res.hero.label)}&note=${encodeURIComponent(res.hero.sub || '')}&up=${res.hero.up ? '1' : '0'}`} target="_blank" rel="noopener">카드 저장</a>}
            </div>
            {res.selYear && ui.yearBar && <YearBar year={res.selYear} hanja={res.seun?.hanja} busy={busy} onChange={switchYear} />}
            {readableSections.length > 0 && <nav className="rd-chapters no-print" aria-labelledby="rd-chapters-label">
              <h3 id="rd-chapters-label">지금 읽을 수 있는 풀이</h3>
              <ReadingMeter open={readableSections.length} total={res.sections.length} />
              <ul>{readableSections.map(({ index, title }) => <li key={index}>
                <button type="button" onClick={() => goToSection(index)}>{title}</button>
              </li>)}</ul>
              {lockedCount > 0 && <p className="rd-help">아래 무료 풀이를 읽은 뒤 상세 {lockedCount}장 구매 여부를 정할 수 있어요.</p>}
            </nav>}
            {!answer && (res.purchasePreview || (catInfo && readingOrder(res.sections,level).some(x=>x.access==='locked'))) && <a className="prp-jump no-print" href="#paid-reading-preview">유료 풀이에 추가되는 내용과 가격 ↓</a>}
            <div id="acc">
              {readingOrder(res.sections, level).map(({ sec, i, access, first, last, count }) => {
                const rank = RANK[sec.tier] ?? 2;
                const open = rank <= level && !!sec.html;
                const locked = rank > level;
                // 고른 상품은 하나의 구매 안내로 묶는다. 목차만 보내고 본문은 결제 확인 후 읽는다.
                if (locked && isCatKey(cat)) {
                  if (!first) return null;
                  const list=readingOrder(res.sections,level);
                  return <PaidReadingPreview key={i} pillars={res.wonguk} cat={cat} excerptShown={!!answer}
                    question={res.focus?.open ? undefined : res.focus?.question} hasFree={list.some(x=>x.access==='free')} chapters={list.filter(x=>x.access==='locked').map(x=>x.sec.t)}
                    journey={res.journey} admin={res.admin} preview={res.purchasePreview} busy={busy}
                    onOpen={()=>{ if (!recovery) setErr(''); setModal(true); }} />;
                }
                const prod = productOfMk(sec.mk);
                const pPrice = catInfo ? catInfo.price : (prod?.price ?? 0);
                const pName = catInfo ? catInfo.name : (prod?.name ?? '개별 상품');
                const openThis = () => { if (!recovery) setErr(''); if (catInfo) setModal(true); else if (prod) openProduct(prod.key); };
                return (
                  <React.Fragment key={i}>
                {first && <ChapterHeading access={access} count={count} product={catInfo} />}
                    {res.purchasePreview && first && access === 'locked' && <PaidReadingPreview excerptShown={!!answer} journey={res.journey} admin={res.admin} preview={res.purchasePreview} busy={busy} onOpen={() => {
                      if (!recovery) setErr(''); if (catInfo) setModal(true); else openProduct(res.purchasePreview!.cat, 'preview');
                    }} />}
                  <div id={'report-section-' + i} className={'sec' + (open && expanded.includes(i) ? ' open' : '') + (locked ? ' locked' : '')} style={{ animationDelay: Math.min(i * 55, 440) + 'ms' }}>
                  <ReadingSectionTitle title={sec.t} index={i} access={access} expanded={expanded.includes(i)}
                    days={sec.mk === '率' ? (level >= 1 ? 30 : 7) : undefined} onToggle={() => toggleSec(i)} />
                  <div className="bd" id={`report-content-${i}`}>
                      {sec.html && res.focus?.mk === sec.mk && <p className="focus-chapter-question">처음 궁금했던 질문 · {res.focus.question}</p>}
                      {sec.html ? <>
                        <div dangerouslySetInnerHTML={{ __html: sec.html }} />
                        {sec.mk==='策' && open && <CashRunway key={res.reportId}/>}
                        {sec.mk === '財' && res.quote && <QuotePractice key={res.reportId} example={res.quote} />}
                      </>
                        : !locked ? null : (
                          <div className="teaser">
                            <div className="ttx" dangerouslySetInnerHTML={{ __html: sec.teaser || '상세 리포트를 구매하면 이 장의 전체 내용이 열립니다.' }} />
                            {catInfo
                              ? last && <button type="button" className="tlink chapter-total" onClick={openThis}>{pName} {count}장 구매 확인 · {won(pPrice)}</button>
                              : <button className="tunlock" onClick={openThis}>{`${pName} 구매 확인 · ${won(pPrice)}`} →</button>}
                          </div>
                        )}
                    </div>
                  </div>
                  </React.Fragment>
                );
              })}
            </div>
            {level < 2 && anyLocked && (catInfo ? null : lockedProducts.length > 0 ? (
              <div className="prodmenu">
                <div className="pmhd"><span className="pmh">필요한 것만 낱개로 여세요</span><span className="pms">묶음 없이 상품별로: 대표님께 필요한 풀이만 고르세요</span></div>
                {lockedProducts.map(p => (
                  <button key={p.key} className="pmrow" onClick={() => openProduct(p.key)} disabled={busy}>
                    <span className="pmtx"><b>{p.name}</b><em>{p.lead}</em></span>
                    <span className="pmpp">{won(p.price)} →</span>
                  </button>
                ))}
              </div>
            ) : null)}
            {agencyOffer}
            {level >= 1 && ui.gauge && (
              <div className="unlocked-note">✓ 결제 확인됨 · 오늘부터 30일 투찰 길일과 유리한 시진이 전부 열렸습니다</div>
            )}
            <InviteShare invite={res.invite} other={otherPerson} place="reading"/>
            <ReportDownload asOf={res.asOf} id={res.reportId} token={res.token} year={res.selYear} paid={level>0} />
            <SupportLinks reportId={res.reportId} />
            <TrustStrip />
            <div className="disc">{isDeep(cat) || cat==='decade' || cat==='newyear' || cat === 'daepyo'
              ? '명리 기반 참고 풀이입니다. 실제 사업 판단에는 계약 조건과 자금 사정을 함께 확인하세요.'
              : <>만세력·십성·오행 상성으로 산출한 명리 기반 참고 정보입니다.<br />실제 투찰금액 산정의 근거로 사용할 수 없습니다.</>}</div>
            </div>
          </div>
        )}
      </main>

      <PersonPicker open={picker.open} kind={picker.kind} onPick={handlePick} onClose={() => setPicker(pp => ({ ...pp, open: false }))} />
      <ClientPicker open={clientPick} onClose={() => setClientPick(false)}
        onPick={c => { setTargets(prev => [...prev.filter(x => x.kind !== 'client'), { kind: 'client', name: c.name, date: c.date }]); setErr(''); }} />

      {/* 입력 단계에서는 바로 다음 동작과 무료 범위만 안내한다. */}
      {!res && !prog && !confirm && mounted && createPortal(
        <div className="rd-bar no-print">
          <div className="rd-bar-tx">
            <b>{catInfo ? catInfo.name : '사주 보기'}</b>
            <span>{cat === 'sajeong' ? '7일 흐름 무료' : '기본 풀이 · 결제 없음'}</span>
          </div>
<button type="button" data-visit-click="review_input" className="go" disabled={busy} onClick={submit}>입력한 정보 확인하기</button>
        </div>
      , document.body)}

      {modal && res && mounted && <Checkout cat={isCatKey(cat)?cat:undefined} sku={passMode?'baljuPass':undefined} needsGender={!passMode&&needsLongCycle(cat)&&!res.hasGender} adviceQuestion={passMode ? undefined : res.consultation?.current.bridge?.issue ?? res.consultation?.current.paidTitle ?? res.purchasePreview?.advice?.question} journey={passMode ? passJourney : res.journey} focus={passMode ? null : res.focus} admin={res.admin} reportId={res.reportId} reportToken={tokParam(res.reportId,res.token)}
        name={passMode ? '발주처 궁합 전체' : catInfo?.name ?? '선택한 풀이'}
        price={passMode ? PRICE_BALJU_PASS : unlockPrice} subject={passMode?res.title:[res.title,displayBirth(f.birth,f.cal,f.leap),res.hasGender&&f.gender?(f.gender==='M'?'남성':'여성'):''].filter(Boolean).join(' · ')}
        ownerStage={mode.stage} selectedConcern={passMode?undefined:res.consultation?.current.question}
        initialGender={f.gender||undefined} onGenderChange={g=>set('gender',g)}
        onEdit={!passMode&&!level&&!recovery?editInput:undefined}
        details={passMode ? [`목록의 발주처 ${CLIENTS.length}곳 상세 풀이`, '한 곳씩 선택해 가상 거래 사례와 서류, 질문 예시 확인'] : ((bidCheck || answer) && res.purchasePreview ? res.purchasePreview.next : catInfo?.gives) ?? [catInfo?.lead ?? '선택한 리포트의 유료 풀이']}
        buyer={buyer} setBuyer={setBuyerPart} consent={consent} setConsent={setConsent}
        busy={busy} error={err} recovery={recovery} onPay={(different,amount,gender) => passMode ? payPass(different,amount) : pay(sku,different,amount,gender)}
        onClose={() => { setModal(false); setPassMode(false); }}
        onCheck={() => location.assign(passMode ? '/thanks?kind=pass' : '/report/' + res.reportId + '?paid=1' + (res.token && res.token!==getTok(res.reportId) ? '&t=' + encodeURIComponent(res.token) : ''))} />}

    </div>
  );
}
