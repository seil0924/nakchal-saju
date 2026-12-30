'use client';
// 홈은 운세 선택 후 입력창을 연다. 본문에 삽입한 카드는 입력을 바로 받는다.
import { TigerBusy, TigerLoader, TigerScene } from '@/app/_components/TigerMotion';
import OwnerRhythm from '@/app/_components/OwnerRhythm';
import type { OwnerCycle } from '@/lib/owner-cycle';
import { useOwnerStage } from './OwnerStagePicker';
import { stageNames, type OwnerStage } from '@/lib/owner-stage';
import BirthCity from '@/app/_components/BirthCity';
import SavedBirth, { RememberChoice } from './SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import NextImage from 'next/image';
import DateSelect from '@/app/_components/DateSelect';
import type {Journey} from '@/lib/funnel';
import { recordAction } from '@/lib/visit-client';
import { newJourney, trackFunnel } from '@/lib/funnel-client';
import { birthDateError, displayBirth, readNumericBirth, relatedSolarDate } from '@/lib/reading-input';
import { GAN, ZHI } from '@/lib/manse-core';
import { GAN_KO, ZHI_KO } from '@/lib/siksin';
import { kstYmd } from '@/lib/kst';
import { sset } from '@/lib/scope';
import InviteShare from './InviteShare';
import {FREE_START} from '@/lib/nav';
import {listings} from '@/lib/offer-menu';
import FortuneArt from './FortuneArt';
import TigerStory from './TigerStory';
import {storyFor} from '@/lib/tiger-stories';
import { gaEvent } from '@/lib/ga';
import { CAT_INFO } from '@/lib/report-categories';
import { passBirth } from '@/lib/birth-pass';
import BidPlanner from '@/app/_components/BidPlanner';
import type { WinDay } from '@/lib/bid-window';
import BusinessWeek from './BusinessWeek';
import type { Brief } from '@/lib/weekly-brief';
import './boss-card.css';
import SamplePassage from './SamplePassage';
import {demoOwner,type DemoPassages,ownerConcerns, concernOf, concernQuestion, type OwnerConcern, type ConcernPreviews} from '@/lib/owner-concern';
import {topicFocus} from '@/lib/owner-topics';
import ConcernAnswer from './ConcernAnswer';
import HomePurchase from './HomePurchase';
import type { PaidPreview } from '@/lib/paid-preview';
import './easy-reading.css';
import ReturnMonth from './ReturnMonth';
import {ReadingPath} from './ReadingPath';
import type {Review} from '@/lib/reviews';

type Tone = 'go' | 'mid' | 'hold';
type Card = {
  concerns?:ConcernPreviews;
  examples: Record<string,PaidPreview>;
  brief:Brief; portrait:{title:string;story:string;bridge:string;month:string;basis:string};
  rhythm: OwnerCycle;
  contract: { question: string; body: string; tip: string };
  partner: { question: string; body: string; tip: string };
  insights: { counts: number[]; basis: string; pillars: string[]; topics: { name: string; question: string; body: string; basis?: string }[] };
  ilgan: { slug: string; name: string; hanja: string; image: string };
  pills: string; el: number;
  boss: { question?: string; group: string; name: string; one: string; fit: string; strong: string; watch: string; passed: number; verdict: string; signals: { title: string; ok: boolean }[]; second: string | null };
  twin: { name: string; en: string; co: string; slug: string; pills: string; el: number; level: 'twin' | 'near' | 'none'; count: number; matched: string[]; story: string };
  twinKr?: { name: string; co: string; slug: string; count: number } | null;
  days?: WinDay[];
  today: { label: string; ganji: string; tone: Tone; star: string; line: string };
  week: { label: string; tone: Tone; isToday: boolean } | null;
  month: { from: string; to: string; ganji: string; tone: Tone; head: string; nextGo: { from: string; head: string } | null } | null;
  year: { year: number; ganjiKo: string; name: string; star: string; head: string; go: number; hold: number; firstGo: string | null; start: string | null };
};
type Input = { birth: string; city?: string; gender?: 'M' | 'F'; time?: string; cal: 'solar' | 'lunar'; leap: boolean };
type Who = 'me' | 'boss';
// 담당자가 대표님 생일로 뽑은 카드는 '내 생일' 저장소(people)에 넣지 않는다. 넣으면 다른 화면이 담당자 본인 생일로 안다.
const BOSS_KEY = 'nv:card:boss';

const LEVEL = { twin: '닮은 사주', near: '가까운 사주', none: '결이 비슷한 사주' } as const;
// 투찰 화면(/today)과 같은 계산, 같은 말(lib/ilgan TONE_LABEL).
const TODAY: Record<Tone, string> = { go: '넣기 편한 날', mid: '보통인 날', hold: '미루는 편이 나은 날' };
const subjects = [
  { title: '사업운', focus: 'card-business', next: '내 강점을 살려 키울 일' },
  { title: '금전운', focus: 'card-money', next: '재물이 들어오는 해와 내 몫' },
  { title: '계약운', focus: 'card-contract', next: '내게 복이 되는 계약' },
  { title: '동업운', focus: 'card-partner', next: '내 곁에 둘 사람' },
] as const;
const steps = (total: number) => ['사주를 세우는 중', '오늘과 이번 달 흐름을 보는 중', `거장 ${total}인과 견주는 중`];
const weekLine = (w: Card['week']) => !w ? '' : w.tone === 'hold' ? '앞으로 7일 평일은 모두 무거운 편입니다.'
  : `앞으로 7일 평일 가운데 ${w.isToday ? '오늘' : w.label}이 가장 ${w.tone === 'go' ? '편합니다' : '무난합니다'}.`;
const monthLine = (m: NonNullable<Card['month']>) => (m.tone === 'go' ? '지금이 움직일 달입니다. ' : '') + (m.nextGo ? `다음 움직일 달은 ${m.nextGo.from}부터입니다.` : '');

function roundRect(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r);
  x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
}

// 저장용 세로 카드(1080x1350). 화면 카드와 같은 내용, 밝은 바탕.
async function drawCard(c: Card, total: number, who: Who): Promise<Blob | null> {
  const W = 1080, H = 1350, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); if (!x) return null;
  const tiger = new Image();
  tiger.src = '/tiger/luck.webp';
  const sans = '"Pretendard GOV", sans-serif';
  const display = 'Jua, ' + sans;
  // 저장 시점에 폰트나 그림을 못 읽어도 기본 글꼴로 내용을 남긴다.
  await Promise.allSettled([document.fonts?.load('80px Jua'), document.fonts?.load('700 36px ' + sans), tiger.decode()]);
  const L = 72, inner = W - L * 2;
  const ink = '#182333', red = '#b83516', blue = '#103f72';
  const text = (str: string, left: number, y: number, size: number, color: string, width = inner, title = false) => {
    x.font = title ? `${size}px ${display}` : `700 ${size}px ${sans}`;
    x.fillStyle = color;
    x.fillText(str, left, y, width);
  };
  x.fillStyle = '#f1f6fb'; x.fillRect(0, 0, W, H);
  text('낙찰사주', L, 105, 56, blue, 320, true);
  text(who === 'boss' ? '우리 대표님의 유형' : '나의 대표 유형', L, 218, 40, red);
  text(c.boss.name, L, 320, 88, ink, 600, true);
  if (tiger.naturalWidth) {
    x.save();
    roundRect(x, 700, 75, 310, 250, 60); x.clip();
    x.drawImage(tiger, 665, 75, 380, 250); x.restore();
  }
  text(`${c.pills} 일주 · ${c.ilgan.name} 일간 · ${c.ilgan.image}`, L, 397, 34, ink);
  x.fillStyle = '#ffffff'; roundRect(x, 40, 444, W - 80, 750, 52); x.fill();
  text(c.boss.one, L + 14, 538, 38, ink, inner - 28);
  text(`거장 ${total}인 중 ${LEVEL[c.twin.level]}`, L + 14, 627, 30, red);
  text(c.twin.name, L + 14, 707, 65, ink, inner - 28, true);
  text(c.twin.co + (c.twin.count ? ` · 겹치는 부호 ${c.twin.count}가지` : ''), L + 14, 762, 30, ink, inner - 28);
  x.fillStyle = '#dba34c'; x.fillRect(L + 14, 812, inner - 28, 2);
  let y = 915;
  function row(label: string, value: string) {
    text(label, L + 14, y, 32, blue, 245);
    text(value, L + 280, y, 40, ink, inner - 295, true);
    y += 102;
  }
  row(`오늘 ${c.today.label}`, TODAY[c.today.tone]);
  if (c.month) row(`${c.month.from}부터`, c.month.head);
  row(`${c.year.year}년 ${c.year.ganjiKo}년`, c.year.head);
  text('nakchalsaju.com  ·  명리 기반 참고 정보', L, 1295, 32, ink);
  return await new Promise<Blob | null>(r => cv.toBlob(b => r(b), 'image/png', 0.95));
}

// place: 어느 화면에 놓였는가(GA 에 남긴다). head 를 주면 본문에 끼우는 모양이 되고, 제목이 카드 안에 들어간다.
// 입력한 정보는 사용자가 확인한 뒤에만 다시 쓴다.
function Pillars({ values }: { values: string[] }) {
  return <dl className="card-pillars">{['연주', '월주', '일주', '시주'].map((name, i) => {
    const pair = values[i];
    const stem = pair && GAN_KO[GAN.findIndex(g => g === pair[0])];
    const branch = pair && ZHI_KO[ZHI.findIndex(z => z === pair[1])];
    return <div key={name}><dt>{name}</dt>
      <dd>{pair ? <><strong lang="zh">{pair}</strong>{stem}{branch}</> : <span>시간<br/>미입력</span>}</dd>
    </div>;
  })}</dl>;
}

export function FounderShortcut({total}:{total:number}) {
  return <Link href="/ceo" onClick={() => gaEvent('founder_test_start', { place:'home' })}>
    <b>닮은 사업가 찾기</b><small>국내외 {total}명과 무료 비교</small>
  </Link>;
}

export default function BossCard({ total, place = 'home', head, passages,landing,review }: { review?:Review; landing?:OwnerConcern; total: number; passages?:DemoPassages; place?: string; head?: { eye: string; title: string; sub: string } }) {
  const mode = useOwnerStage();
  const [resultStage,setResultStage] = useState<OwnerStage>();
  const embed = !!head;
  const STEPS = steps(total);
  const [f, setF] = useState<Input>({ birth: '', cal: 'solar', leap: false });
  const [moreBirth,setMoreBirth]=useState(false);
  const [pickDate, setPickDate] = useState(false);
  const birthId = useId();
  const [who, setWho] = useState<Who>('me');
  const [res, setRes] = useState<Card | null>(null);
  const [storyKey,setStoryKey]=useState(0);
  const [showMore,setShowMore]=useState(false);
  const [picked,setPicked]=useState<OwnerConcern>(landing??'contracts');
  const [entryOpen,setEntryOpen]=useState(false);
  const story=landing&&storyFor(landing);
  const related=({contracts:'calendar',income:'annual',trust:'duo',expand:'daeun',continue:'annual',relief:'annual',start:'annual'} as const)[picked];
  const topic=subjects.findIndex(s=>s.focus===topicFocus(concernOf(picked)!.topic));
  const reading=res?.concerns?.[picked];
  const [sample, setSample] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const entry = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const checkoutGender=useRef<Input['gender']>();
  const draftJourney=useRef<Journey|null>(null);
  const [journey,setJourney]=useState<Journey|null>(null);
  const [resultId, setResultId] = useState(0);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [exampleError, setExampleError] = useState('');
  const out = useRef<HTMLDivElement>(null);
  const [remember, setRemember] = useState(true);
  const [manual, setManual] = useState(false);
  // 결과는 제출한 값에 고정한다. 수정 창 안의 임시 값은 재계산이 끝난 뒤에만 넘긴다.
  const [editing, setEditing] = useState<{ input: Input; remember: boolean; who: Who } | null>(null);
  const submitted = editing?.input ?? f;

  // 렌더링이 느려도 실제 결과가 붙은 뒤에 초점을 옮긴다.
  useEffect(() => {
    if (!res) return;
    out.current?.focus({ preventScroll: true });
    out.current?.scrollIntoView({ block: 'start' });
  }, [res]);

  function startJourney(){
    const j=newJourney('home','daepyo');
    draftJourney.current=j && {...j,edition:4};
    recordAction('owner_v3');
    trackFunnel(draftJourney.current,'input_view');
  }
  function beginBirth(){
    if(!draftJourney.current)startJourney();
    trackFunnel(draftJourney.current,'birth_start');
  }
  async function run(input: Input, example = false) {
    setExampleError(''); setErr('');
    if(!example && !mode.requireStage()) { recordAction('stage_missing'); return; }
    const ownerStage=example?'running':mode.stage;
    const bad = !pickDate && input.birth.length < 10
      ? '생년월일을 숫자 8자리로 입력해 주세요.'
      : birthDateError(input.birth, input.cal, input.leap);
    if (bad || relatedSolarDate(input.birth, input.cal, input.leap) > kstYmd()) {
      recordAction('birth_error');
      setErr(bad || '오늘까지의 생년월일을 입력해 주세요.');
      requestAnimationFrame(()=>{
        const field=document.getElementById(birthId) ?? entry.current?.querySelector<HTMLElement>('.bc-birth select');
        field?.focus({preventScroll:true});field?.scrollIntoView({block:'center'});
      });
      return;
    }
    // 유효한 날짜로 제출한 시점. 예시와 검증 실패는 제외하고 입력값은 전송하지 않는다.
    if(!example) {
      if(!draftJourney.current)startJourney();
      trackFunnel(draftJourney.current,'birth_complete');
    }
    const id = ++request.current;
    setBusy(true); setStep(0);
    const tick = setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 600);
    try {
      const r = await fetch('/api/card', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({...input,ownerStage}) });
      if (!r.ok) throw new Error();
      const j = await r.json() as Card;
      if (id !== request.current) return;
      entry.current?.close();
      setEditing(null);checkoutGender.current=undefined;
      setResultStage(ownerStage); setExpanded(false); setSample(example); setResultId(id); setRes(j);
      if (example) return;
      const currentJourney=draftJourney.current ?? newJourney('home','daepyo');
      const resultJourney=currentJourney && {...currentJourney,edition:4 as const,ownerStage};
      draftJourney.current=null;
      setJourney(resultJourney);
      trackFunnel(resultJourney,'entry_result');
      gaEvent('card_generate', { place, who });
      if (!remember) return;
      if (who === 'boss') sset(BOSS_KEY, JSON.stringify(input));
      else rememberBirth(input);
    } catch {
      if (id === request.current) {
        if (example) setExampleError('예시를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        else setErr('풀이를 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.');
      }
    }
    finally { if (tick) clearInterval(tick); if (id === request.current) setBusy(false); }
  }

  // 로고로 돌아오면 저장 정보는 그대로 두고 첫 화면을 보여 준다.
  // 같은 페이지에서 누르면 문서 이동 없이 hashchange만 발생한다.
  useEffect(() => {
    if (embed) return;
    function showHome() {
      // 전체 메뉴의 그림 바로가기도 같은 입력창과 저장 정보를 사용한다.
      if (!landing && window.location.hash.startsWith('#ask-')) {
        const choice = concernOf(window.location.hash.slice(5));
        if (!choice) return;
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + '#card');
        setShowMore(ownerConcerns.slice(4).some(c => c.id === choice.id));
        recordAction(`concern_${choice.id}`);
        setPicked(choice.id);
        openForm();
        return;
      }
      if (window.location.hash !== '#home') return;
      setShowMore(false);
      setManual(false); setEditing(null); entry.current?.close();
      ++request.current;
      setStoryKey(k=>k+1); setRes(null); setSample(false); setExpanded(false);
      setBusy(false); setErr(''); setExampleError(''); setPicked('contracts');
      mode.select(); setMoreBirth(false); setWho('me'); setPickDate(false); setF({ birth: '', cal: 'solar', leap: false });
      window.history.replaceState(window.history.state, '', '/');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    showHome();
    window.addEventListener('hashchange', showHome);
    return () => window.removeEventListener('hashchange', showHome);
  }, [embed, landing]);

  const carry = () => passBirth({ ...f, ownerStage:resultStage, skipSave: remember ? undefined : true, other: who === 'boss' ? true : undefined });
  const enc = encodeURIComponent;
  const boss = who === 'boss';
  const birthLabel = boss ? '대표님 생년월일' : '내 생년월일';

  const current = res && (res.examples[subjects[topic].focus].fortune ?? [
    { ...res.insights.topics[0], detail: res.insights.topics[2].body + ' 먼저 살펴볼 분야는 ‘' + res.boss.fit + '’입니다.' },
    { ...res.insights.topics[1], detail: res.insights.topics[1].basis },
    { ...res.contract, detail: res.contract.tip },
    { ...res.partner, detail: res.partner.tip },
  ][topic]);
  function openForm() {
    startJourney();
    ++request.current;
    setBusy(false); setErr(''); setExampleError(''); entry.current?.showModal(); setEntryOpen(true);
  }
  function editResult(clear: boolean) {
    setMoreBirth(!clear && !!(f.time || f.gender || checkoutGender.current));
    if(!clear && checkoutGender.current)setF(prev=>({...prev,gender:checkoutGender.current}));
    mode.select(clear?undefined:resultStage);
    setEditing({ input: f, remember, who });
    setManual(true); setPickDate(false);
    if (clear) setF({ birth: '', cal: 'solar', leap: false });
    requestAnimationFrame(openForm);
  }
  function cancelEntry() {
    ++request.current;
    if (editing) {
      mode.select(resultStage); setF(editing.input); setRemember(editing.remember); setWho(editing.who); setEditing(null);
    }
    setBusy(false); setErr(''); entry.current?.close();
  }

  function restart() {
    if (!sample && !embed) return editResult(true);
    ++request.current;
    setManual(!sample); setRes(null); setSample(false); setExpanded(false); setErr('');
    setPickDate(false); setF({ birth: '', cal: 'solar', leap: false });
    requestAnimationFrame(() => {
      document.getElementById(birthId + '-start')?.focus({ preventScroll: true });
      if (embed) document.getElementById(birthId)?.focus();
      else {
        window.scrollTo(0, 0);
        openForm();
      }
    });
  }

  function switchPerson(next: Who) {
    if (next === who) return;
    setMoreBirth(false);
    if(next==='boss')recordAction('stage_running');
    mode.select(next==='boss'?'running':undefined); setManual(false); setWho(next); setErr(''); setPickDate(false);
    setF({ birth: '', cal: 'solar', leap: false });
  }
  function changeBirth(birth: string) {
    setF(current => ({ ...current, birth }));
    setErr('');
  }

  async function save() {
    if (!res) return;
    const blob = await drawCard(res, total, who); if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'nakchalsaju-card.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    gaEvent('card_save', { place, who });
  }

  const completeBirth=f.birth.length===10;
  const dateFeedback=completeBirth ? birthDateError(f.birth,f.cal,f.leap) ||
    (relatedSolarDate(f.birth,f.cal,f.leap)>kstYmd()?'오늘까지의 생년월일을 입력해 주세요.':'') : '';
  const optionalValue=[f.time, f.time && f.city, f.gender==='M'?'남성':f.gender==='F'?'여성':''].filter(Boolean).join(' · ');
  const form = (
        <form className="bc-form" onSubmit={event => { event.preventDefault(); if (!busy) void run(f); }}>
          {!embed && <div className="tiger-form-title">
            <span>✿　낙찰사주</span>
            <h2 id={birthId + '-title'}>무료 사주 보기</h2>
            <button type="button" aria-label="닫기" onClick={cancelEntry}>×</button>
          </div>}
          {head && <p className="bc-head"><b>{head.eye}</b><strong>{head.title}</strong><span>{head.sub}</span></p>}
          {busy ? <TigerLoader label={STEPS[step]} /> : <>
          {!embed && <p className="concern-prompt">{concernQuestion(picked,mode.stage)}</p>}
          {mode.picker()}
          <fieldset className="bc-form-controls" disabled={busy} aria-label="사주 정보">
            <div className="bc-who" role="group" aria-label="누구의 카드인지">
              <button type="button" className={!boss ? 'on' : undefined} aria-pressed={!boss} onClick={() => switchPerson('me')}>내 생일로</button>
              <button type="button" className={boss ? 'on' : undefined} aria-pressed={boss} onClick={() => switchPerson('boss')}>우리 대표님 생일로</button>
            </div>
          </fieldset>
          <SavedBirth key={who} other={boss} skip={manual || !!f.birth} action="이 정보로 보기"
            onNew={() => { setManual(true); requestAnimationFrame(() => document.getElementById(birthId)?.focus()); }}
            onEdit={({ birth, time, city, cal, leap, gender }) => {
              beginBirth();
              setMoreBirth(!!(time || gender));
              setF({ birth, time, city, cal, leap, gender });
              requestAnimationFrame(() => document.getElementById(birthId)?.focus());
            }}
            onUse={({ birth, time, city, cal, leap, gender }) => {
              beginBirth();
              if(!mode.requireStage()) return;
              const input = { birth, time, city, cal, leap, gender };
              setF(input); void run(input);
            }}>
          <fieldset className="bc-form-controls" aria-label="생년월일 입력" onChange={()=>setErr('')}>
            <div className="bc-cal" role="group" aria-label="달력" onClick={()=>setErr('')}>
              <button type="button" className={f.cal === 'solar' ? 'on' : undefined} aria-pressed={f.cal === 'solar'} onClick={() => setF(s => ({ ...s, cal: 'solar', leap: false }))}>양력</button>
              <button type="button" className={f.cal === 'lunar' && !f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && !f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: false }))}>음력</button>
              <button type="button" className={f.cal === 'lunar' && f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: true }))}>음력 윤달</button>
            </div>
            <div className="bc-birth" onChangeCapture={beginBirth}>
              <div className="bc-birth-heading">
                {pickDate ? <span id={`${birthId}-label`}>{birthLabel}</span> : <label htmlFor={birthId}>{birthLabel}</label>}
                <button type="button" className="bc-date-mode" onClick={() => { setPickDate(!pickDate); setErr(''); }}>
                  {pickDate ? '숫자로 입력' : '연월일 골라서 입력'}
                </button>
              </div>
              {pickDate ? (
                <div role="group" aria-labelledby={`${birthId}-label`}>
                  <DateSelect value={birthDateError(f.birth, f.cal, f.leap) ? '' : f.birth} onChange={changeBirth} cal={f.cal} leap={f.leap} />
                </div>
              ) : (
                <input className="bc-date-input" id={birthId} type="text" inputMode="numeric" placeholder="예시 19750315"
                  autoComplete={boss ? 'off' : 'bday'} value={f.birth.replace(/-/g, '')}
                  aria-invalid={!!(dateFeedback || (!completeBirth && err))} aria-describedby={birthId+"-feedback"}
                  onChange={event => {
                    const { digits, date } = readNumericBirth(event.target.value);
                    changeBirth(date || digits);
                  }} />
              )}
            </div>
            <div id={birthId+'-feedback'} className="birth-feedback" aria-live="polite">
              {err || dateFeedback ? <p className="bc-err" role="alert">{err || dateFeedback}</p>
                :completeBirth && <p>{displayBirth(f.birth,f.cal,f.leap)}</p>}
            </div>
            <button type="button" className="birth-extras" aria-expanded={moreBirth} aria-controls={birthId+'-extras'} onClick={()=>setMoreBirth(!moreBirth)}>
              <span>태어난 시간·성별 {moreBirth?'접기':'입력'} <small>선택</small>
                {!moreBirth && optionalValue && <strong>{optionalValue}</strong>}</span>
              <span aria-hidden="true">{moreBirth?'−':'＋'}</span>
            </button>
            <div id={birthId+'-extras'} hidden={!moreBirth} className="birth-optional">
            <label className="tiger-time">태어난 시간 (모르면 건너뛰세요)
              <input type="time" value={f.time || ''} onChange={e => setF({ ...f, time: e.target.value, city: e.target.value ? f.city : undefined })} />
            </label>
            {f.time && <BirthCity city={f.city} onChange={value => setF({ ...f, city: value })} />}
            <div className="cycle-gender">
              <span>성별 (개인 대운 계산에 사용)</span>
              <div className="bc-cal" role="group" aria-label="대운 계산용 성별">
                {([undefined, 'M', 'F'] as const).map((g, i) =>
                  <button key={i} type="button" className={f.gender === g ? 'on' : undefined} aria-pressed={f.gender === g} onClick={() => setF({ ...f, gender: g })}>
                    {['선택 안 함', '남', '여'][i]}
                  </button>)}
              </div>
            </div>
            </div>
          </fieldset>
          <RememberChoice checked={remember} change={setRemember} />
          <button type="submit" className="bc-go">
            {boss ? '대표님 사주 무료로 보기' : '무료 풀이 보기'}
          </button>
          <p className="bc-assure">{boss ? '대표님 동의를 받고 입력해 주세요.' : '가입이나 결제 없이 바로 읽을 수 있어요.'}</p>
          </SavedBirth>
          </>}
        </form>
  );
  return (
    <div className={embed ? 'bc embed' : 'bc'} id={embed ? undefined : 'card'}>
      {!embed && <dialog className="tiger-entry" aria-labelledby={birthId + '-title'} ref={entry} onClose={()=>setEntryOpen(false)} onCancel={cancelEntry}>
        {(!res || editing) && form}
      </dialog>}
      {!res && (embed ? form : story && landing ? <div className="tiger-start">
        <TigerStory key={storyKey} onStory={setPicked} landing={landing} blocked={entryOpen||busy} onChoose={id=>{setPicked(id);openForm();}}/>
        <div className="tiger-controls concern-choices ts-offer">
          <h2>{concernQuestion(landing)}</h2>
          <p>{story.detail}</p>
          <button type="button" data-concern={landing} className="tiger-go" onClick={()=>{setPicked(landing);openForm();}}>내 사주 무료로 보기 <span aria-hidden="true">→</span></button>
          <small>기본 풀이 무료 · 가입이나 카드 등록 없이</small>
          <button type="button" className="tiger-link" disabled={busy} onClick={()=>{setPicked(landing);void run(demoOwner,true);}}>
            {busy?<TigerBusy>예시를 불러오는 중</TigerBusy>:'생년월일 없이 예시 읽기'}
          </button>
          {exampleError&&<p role="alert" className="bc-err">{exampleError}</p>}
        </div>
        <Link className="tiger-ceo" href="/ceo" onClick={() => gaEvent('founder_test_start', { place: 'home' })}>
          <TigerScene mood="match"/><span><small>국내외 사업가 {total}명 · 무료 테스트</small><b>내 사주는 누구와 닮았을까?</b></span><strong>→</strong>
        </Link>
      </div> : <div className="h6-door">
        <div className="h6-welcome" aria-hidden="true">
          <div className="h6-sky"><i/><i/><i/><i/></div>
          <span>사장님</span>
          <p>뭐가 마음에 걸리세요?</p>
          <NextImage src="/tiger/smile.webp" width={768} height={512} sizes="(max-width: 550px) 96vw, 480px" alt="" priority />
        </div>
        <div className="h6-picker concern-choices">
          {!embed && !landing && <ReturnMonth choose={id=>{setPicked(id);switchPerson('me');setManual(false);openForm();}}/>}
          <div className="h6-prompt"><h2>내 고민으로 사주 보기</h2><span>기본 무료</span></div>
          <div className="concern-list" id={birthId+'-choices'} role="group" aria-label="고민을 골라 내 사주 무료로 보기">
            {ownerConcerns.map(({id,label},i)=><button key={id} type="button" data-concern={id}
              id={i===0?birthId+'-start':undefined}
              hidden={i>=4&&!showMore}
              onClick={()=>{setPicked(id); openForm();}}>
              <FortuneArt name={id}/><span>{label}</span>
            </button>)}
          </div>
          <button type="button" className="h6-more-choices" aria-controls={birthId+'-choices'} aria-expanded={showMore}
            onClick={()=>{
              setShowMore(!showMore);
              if (!showMore) requestAnimationFrame(()=>document.querySelector<HTMLElement>('.h6-picker [data-concern="expand"]')?.focus());
            }}>
            {showMore?'다른 고민 접기':'다른 고민도 보기'} <span aria-hidden="true">{showMore?'⌃':'⌄'}</span>
          </button>
          <nav className="bid-links" aria-label="입찰과 계약 바로가기">
            <h3>오늘 입찰이나 중요한 계약을 앞두셨나요?</h3>
            <div>
              <Link href={FREE_START.href}>오늘의 투찰운</Link>
              <Link href="/reading?cat=calendar">사업 택일 달력</Link>
              <Link href="/balju">발주처 궁합</Link>
            </div>
            <p>명리 참고용입니다. 낙찰 확률이나 투찰금액을 예측하지 않습니다.</p>
          </nav>
          <Link className="h6-year-front" href="/fortune/2027">
            <img src="/tiger/red-sheep.svg" alt="" width="78" height="63"/>
            <span><small>정미년 · 붉은 양의 해</small><b>2027 신년운세</b></span>
            <strong>무료 맛보기 <span aria-hidden="true">›</span></strong>
          </Link>
          <button type="button" className="h6-example" disabled={busy} onClick={() => {setPicked('contracts');void run(demoOwner,true);}}>
            {busy ? <TigerBusy>예시를 불러오는 중</TigerBusy> : '생년월일 없이 예시 보기'}
          </button>
          {exampleError && <p role="alert" className="bc-err">{exampleError}</p>}
        </div>
      </div>)}
      {res && current && (
        <div className="bc-out" data-personal={reading && !sample || undefined} ref={out} tabIndex={-1}>
          <div className="tiger-result">
            <div className="tiger-portrait">
              <div className="tiger-identity">
                <p className="tiger-heading">{sample ? '예시 · 현직 대표' : boss ? '우리 대표님의 유형' : '나의 대표 유형'}</p>
                <h2>{res.boss.name}</h2>
                <img src="/tiger/result.webp" width="382" height="177" alt="" />
                <p className="easy-verdict">{res.boss.one}</p>

              </div>
            </div>
            <div className="tiger-story">
              {!sample && <ReadingPath cat="daepyo" onJump={()=>trackFunnel(journey,'offer_jump')} target={birthId+'-offer-price'}/>}
              <div className="tiger-panel">
                <div className="tiger-flower">✿　{sample ? '무료 풀이 예시' : (resultStage?stageNames[resultStage]+' · ':'')+'무료 기본 풀이'}</div>
                {reading ? <ConcernAnswer key={picked} reading={reading} sample={sample} onTraitOpen={sample?undefined:()=>trackFunnel(journey,'trait_open')}/> : <>
                <div aria-live="polite"><h3 key={topic}>{current.question}</h3><p>{current.body}</p></div>
                <h4>✿　내 사주를 들여다보면</h4>
                <p>{current.detail}</p>
                {sample && res.examples[subjects[topic].focus].advice && <>
                  <h4>✿　이렇게 해보세요 · 예시</h4>
                  <p>{res.examples[subjects[topic].focus].advice?.first}</p>
                </>}
                </>}
                {sample && passages && reading?.paidTitle===passages[picked].title && <section className="demo-chapter">
                  <h4>상세 풀이 예시 · 첫 두 문단</h4>
                  <SamplePassage passage={passages[picked]}/>
                </section>}
                <div hidden={!expanded} id={birthId + '-detail'}>
                  <h4>✿　타고난 사주 구성</h4>
                  {res.rhythm && <p className="pillar-note">{sample?'예시 · 양력 1980년 8월 4일':displayBirth(submitted.birth,submitted.cal,submitted.leap)}<br/>{res.rhythm.timeNote}</p>}
                  <Pillars values={res.insights.pillars} />
                <div className="tiger-elements" role="group" aria-label="오행 분포">
                  {res.insights.counts.map((n,i) => <span key={i} className={n === Math.max(...res.insights.counts) ? 'strongest' : ''}>{'목화토금수'[i]}<b>{n}</b></span>)}
                </div>
                  <p className="pillar-note">{sample ? '예시 · ' : ''}{res.ilgan.name} 일간 · {res.ilgan.image}</p>
                  <p>{res.insights.basis}</p>
                  {res.portrait && <>
                    <h4>✿　{res.portrait.title}</h4>
                    <p>{res.portrait.story} {res.portrait.bridge}</p>
                    <p className="pillar-note">{res.portrait.basis}</p>
                    <p><b>최근 거래를 떠올려 보세요.</b> {res.portrait.month}</p>
                  </>}
                </div>
              </div>
              <div className="tiger-actions">
                <button className={expanded?"tiger-link tiger-fold":"tiger-link tiger-basis"} type="button" aria-expanded={expanded} aria-controls={birthId + '-detail'} onClick={() => {
                  setExpanded(!expanded);
                  requestAnimationFrame(() => {
                    const detail = document.getElementById(birthId + '-detail');
                    (expanded ? detail?.closest('.tiger-panel') : detail)?.scrollIntoView({block:expanded ? 'start' : 'nearest'});
                  });
                }}>{expanded ? '사주표 접기 ↑' : '사주표와 풀이 근거 보기 · 무료 ↓'}</button>
                {sample && <button type="button" className="tiger-link" onClick={restart}>내 생년월일로 보기</button>}
              </div>
            </div>
          </div>
          {!sample && <HomePurchase typeName={res.boss.name} onGenderChange={gender=>{checkoutGender.current=gender;}} review={review} founderName={res.twin.name} key={resultId} id={birthId+'-offer'} topic={subjects[topic].title}
            reading={reading} input={{...submitted,ownerStage:resultStage,concern:reading?.id}} journey={journey} boss={boss} focusId={subjects[topic].focus}
            preview={res.examples[subjects[topic].focus]}
            onEdit={embed ? undefined : ()=>editResult(false)}
            onReturn={()=>{out.current?.focus({preventScroll:true});out.current?.scrollIntoView({block:'start'});}}/>}
          <div className="other-concern">
            <label className="concern-change">
              <span>다른 고민 무료로 보기</span>
              <select value={picked} onChange={event=>{
                const next=event.target.value as OwnerConcern;
                if(!sample)recordAction(`concern_${next}`);
                setPicked(next);setExpanded(false);
                requestAnimationFrame(()=>{out.current?.focus({preventScroll:true});out.current?.scrollIntoView({block:'start'});});
              }}>
                {ownerConcerns.map(({id,brief})=><option key={id} value={id}>{brief}</option>)}
              </select>
            </label>
          </div>
          {!sample && <div className="tiger-actions">
                {!embed && <button type="button" className="tiger-link" onClick={() => editResult(false)}>사업 상황·입력 정보 수정</button>}
                <button type="button" className="tiger-link" onClick={restart}>다른 생일로 보기</button>
          </div>}
          {sample ? <p className="bc-note">예시 명식으로 본 풀이입니다. 입력 정보는 저장되지 않습니다.</p> : <>
          <Link id={birthId + '-match'} className="tiger-ceo" href="/ceo?bp=1" onClick={() => { carry(); gaEvent('founder_test_start', { place: 'result' }); }}>
            <TigerScene mood="celebrate"/><span><small>무료 · 나와 사주가 닮은 사업가 3인</small><b>{res.twin.name} 말고 또 누구?</b></span><strong>→</strong>
          </Link>
          <details className="extra-reading" key={'twin'+resultId}>
          <summary>나와 {res.twin.name}의 공통점</summary>
          <div className="bc-card">
            <p className="bc-me"><b data-ink={res.el}>{res.pills}</b>{res.ilgan.name} 일간 · {res.ilgan.image}</p>
            <div className="bc-is">
            <ul className="bc-two">
              <li><span>강점</span>{res.boss.strong}</li>
              <li><span>챙길 것</span>{res.boss.watch}</li>
            </ul>
            <div className="bc-sig">
              <span className="bc-dots" aria-hidden="true">{res.boss.signals.map(s => <i key={s.title} className={s.ok ? 'ok' : undefined} />)}</span>
              대표 신호 5개 중 <b>{res.boss.passed}개</b>
              <Link href="/sajang">신호 풀이 보기</Link>
            </div>

            <Link className="bc-twin" href={`/ceo/${enc(res.twin.slug)}`}>
              <b data-ink={res.twin.el}>{res.twin.pills}</b>
              <span>
                <em>거장 {total}인 중 {LEVEL[res.twin.level]}</em>
                <strong>{res.twin.name}</strong>
                <small>{res.twin.co}{res.twin.count ? ` · 겹치는 부호 ${res.twin.count}가지` : ''}</small>
              </span>
              <i aria-hidden="true">→</i>
            </Link>
            {res.twin.matched.length > 0 && <p className="bc-chips">{res.twin.matched.map(m => <span key={m}>{m}</span>)}</p>}
            {res.twinKr && (
              <Link className="bc-kr" href={`/ceo/${enc(res.twinKr.slug)}`}>
                <span>국내 창업주 중에서는 <strong>{res.twinKr.name}</strong>({res.twinKr.co.replace(' · 한국', '')}) · 겹치는 부호 {res.twinKr.count}가지</span><i aria-hidden="true">→</i>
              </Link>
            )}
            </div>
          </div>
          </details>
          </>}
          {!sample && <div className="bc-acts">
            <InviteShare place="home" invite={res.twin} other={boss} save={save}/>
          </div>}
          {!sample && <div className="result-related">
            <Link href={'/product/'+related}>
              {{calendar:'계약 날짜를 비교하려면',duo:'동업자와 두 사람의 역할을 보려면',daeun:'우리 회사의 흐름을 보려면',annual:'월별 거래 사례와 계획을 보려면'}[related]}
              <b>{listings[related].name} 안내 →</b>
            </Link>
          </div>}
          <h2 className="easy-more">더 볼 수 있는 무료 운세</h2>
          {!sample && <a className="tiger-ceo" href="/myeongdang?bp=1" onClick={carry}>
            <TigerScene mood="read"/><span><small>개운 명당 지도</small><b>내 오행에 맞는 장소와 방문일</b></span><strong>→</strong>
          </a>}
          <details className="extra-reading" key={'today'+resultId} open={sample}>
            <summary>오늘 살펴볼 사업·금전·계약·동업운</summary>
          <div className="bc-free-more">
              <div className="easy-today">
                  <h3>오늘 살펴볼 네 가지</h3>
                  <ul>{subjects.map((x,i)=><li key={x.focus}><b>{x.title}</b><span>{res.brief[0].actions[i]}</span></li>)}</ul>
                </div>
          </div>
          </details>
          <details className="extra-reading" key={'years'+resultId} open={sample}>
          <summary>내 대운표와 올해 운세</summary>
          <div id={birthId + '-cycles'}>
            <OwnerRhythm key={resultId} rhythm={res.rhythm} topic={topic}
              onEdit={!sample && !embed ? () => editResult(false) : undefined}
              birthLabel={sample ? '예시 사주' : displayBirth(submitted.birth, submitted.cal, submitted.leap)} />
          </div>
          </details>
          {!sample && <>
          <details className="extra-reading" key={'week'+resultId}>
          <summary>주간 운세와 투찰 날짜</summary>
          <div className="bc-card">
            <div className="bc-flow" id={`${birthId}-flow`}>
            {res.brief && <BusinessWeek key={resultId+"-"+topic} days={res.brief} initial={topic} />}
            <p className="bc-k">{boss ? '우리 대표님의 지금 흐름' : '지금 내 흐름'}</p>
            <Link className="bc-row" href={`/today/${enc(res.ilgan.slug)}`}>
              <span><em>오늘 {res.today.label} · 일진 {res.today.ganji}</em><strong className={'t-' + res.today.tone}>{TODAY[res.today.tone]}</strong><small>{res.today.line}{res.week ? ' ' + weekLine(res.week) : ''}</small></span>
              <i aria-hidden="true">→</i>
            </Link>
            {res.days && res.days.length > 0 && <BidPlanner days={res.days} today={res.days[0].ymd} place={place} onCompare={carry} />}
            {res.month && (
              <div className="bc-row">
                <span><em>지금 달 · {res.month.from}부터 {res.month.to}까지</em><strong className={'t-' + res.month.tone}>{res.month.head}</strong>{monthLine(res.month) && <small>{monthLine(res.month)}</small>}</span>
              </div>
            )}
            <Link className="bc-row" href={`/saeobunse/${res.year.year}/${enc(res.ilgan.slug)}`}>
              <span><em>{res.year.year}년 {res.year.ganjiKo}년{res.year.start ? ` · ${res.year.start} 입춘부터` : ''}</em><strong>{res.year.head}</strong><small>열두 달 중 움직일 달 {res.year.go}번, 조심할 달 {res.year.hold}번{res.year.firstGo ? ` · 첫 움직일 달은 ${res.year.firstGo}` : ''}</small></span>
              <i aria-hidden="true">→</i>
            </Link>

            </div>
          </div>

          </details>
          <p className="bc-note">전통 명리로 살핀 참고 정보입니다. 실제 낙찰이나 수익을 예측하지 않습니다. 거장은 공개된 출생일 기준입니다.</p>
          </>}
        </div>
      )}
    </div>
  );
}
