'use client';
// 홈은 운세 선택 후 입력창을 연다. 본문에 삽입한 카드는 입력을 바로 받는다.
import { TigerBusy, TigerLoader, LuckyCoin, TigerScene } from '@/app/_components/TigerMotion';
import OwnerRhythm from '@/app/_components/OwnerRhythm';
import type { OwnerCycle } from '@/lib/owner-cycle';
import BirthCity from '@/app/_components/BirthCity';
import { koreaCity } from '@/lib/korea-city';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { useEntryJourney } from '@/app/_components/FunnelObserver';
import { trackFunnel } from '@/lib/funnel-client';
import { birthDateError, readNumericBirth, validBirthTime, relatedSolarDate } from '@/lib/reading-input';
import { kstYmd } from '@/lib/kst';
import { migrateLegacy, peopleOf, savePerson } from '@/lib/people';
import { sget, sset } from '@/lib/scope';
import { shareLink } from '@/lib/share-client';
import { EL_HEX } from '@/lib/preview';
import { gaEvent } from '@/lib/ga';
import { CAT_INFO } from '@/lib/report-categories';
import { passBirth } from '@/lib/birth-pass';
import BidPlanner from '@/app/_components/BidPlanner';
import type { WinDay } from '@/lib/bid-window';
import './boss-card.css';

type Tone = 'go' | 'mid' | 'hold';
type Card = {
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
const WHO_KEY = 'nv:card:who', BOSS_KEY = 'nv:card:boss';

const LEVEL = { twin: '닮은 사주', near: '가까운 사주', none: '결이 비슷한 사주' } as const;
// 투찰 화면(/today)과 같은 계산, 같은 말(lib/ilgan TONE_LABEL).
const TODAY: Record<Tone, string> = { go: '넣기 편한 날', mid: '보통인 날', hold: '미루는 편이 나은 날' };
const subjects = [
  { title: '사업운', focus: 'card-business', next: '내 강점에 맞는 업종과 첫 상품' },
  { title: '금전운', focus: 'card-money', next: '다음 견적에 넣을 숨은 비용' },
  { title: '계약운', focus: 'card-contract', next: '거래처에 건넬 질문과 정산 예시' },
  { title: '동업운', focus: 'card-partner', next: '역할과 비용을 나누는 대화 예시' },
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
  const ink = '#301d10', red = '#b83516', blue = '#103f72';
  const text = (str: string, left: number, y: number, size: number, color: string, width = inner, title = false) => {
    x.font = title ? `${size}px ${display}` : `700 ${size}px ${sans}`;
    x.fillStyle = color;
    x.fillText(str, left, y, width);
  };
  x.fillStyle = '#ffdf76'; x.fillRect(0, 0, W, H);
  text('낙찰사주', L, 105, 56, blue, 320, true);
  text(who === 'boss' ? '우리 대표님의 유형' : '나의 대표 유형', L, 218, 40, red);
  text(c.boss.name, L, 320, 88, ink, 600, true);
  if (tiger.naturalWidth) {
    x.save();
    roundRect(x, 700, 75, 310, 250, 60); x.clip();
    x.drawImage(tiger, 665, 75, 380, 250); x.restore();
  }
  text(`${c.pills} 일주 · ${c.ilgan.name} 일간 · ${c.ilgan.image}`, L, 397, 34, ink);
  x.fillStyle = '#fff7e3'; roundRect(x, 40, 444, W - 80, 750, 52); x.fill();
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
// 본문에서는 되살린 카드를 먼저 펼치지 않는다. 글을 읽으러 온 사람 앞에 긴 카드가 끼어들면 방해가 된다. 날짜만 채워 둔다.
export default function BossCard({ total, place = 'home', head }: { total: number; place?: string; head?: { eye: string; title: string; sub: string } }) {
  const embed = !!head;
  const STEPS = steps(total);
  const [f, setF] = useState<Input>({ birth: '', cal: 'solar', leap: false });
  const [pickDate, setPickDate] = useState(false);
  const birthId = useId();
  const [who, setWho] = useState<Who>('me');
  const [res, setRes] = useState<Card | null>(null);
  const [choice, setChoice] = useState('');
  const topic = Number(choice);
  const [sample, setSample] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const entry = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [exampleError, setExampleError] = useState('');
  const [active, setActive] = useState(false);   // 이번 방문에서 직접 뽑았는가(되살린 카드는 유입으로 세지 않는다)
  const out = useRef<HTMLDivElement>(null);
  const fromLogo = useRef(false);

  // 렌더링이 느려도 실제 결과가 붙은 뒤에 초점을 옮긴다. 자동 복원 시에는 스크롤을 유지한다.
  useEffect(() => {
    if (!res || !(active || sample)) return;
    out.current?.focus({ preventScroll: true });
    out.current?.scrollIntoView({ block: 'start' });
  }, [res, active, sample]);

  async function run(input: Input, silent = false, w: Who = who, example = false) {
    setExampleError(''); setErr('');
    const bad = !silent && !pickDate && input.birth.length < 10
      ? '생년월일을 숫자 8자리로 입력해 주세요.'
      : birthDateError(input.birth, input.cal, input.leap);
    if (bad || relatedSolarDate(input.birth, input.cal, input.leap) > kstYmd()) {
      if (!silent) setErr(bad || '오늘까지의 생년월일을 입력해 주세요.');
      return;
    }
    const id = ++request.current;
    if (!silent) { setBusy(true); setStep(0); }
    const tick = silent ? null : setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 600);
    try {
      const r = await fetch('/api/card', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
      if (!r.ok) throw new Error();
      const j = await r.json() as Card;
      if (id !== request.current) return;
      entry.current?.close();
      setExpanded(false); setSample(example); setRes(j); setActive(!silent && !example);
      if (example) return;
      if (!silent) {
        gaEvent('card_generate', { place, who: w, boss_type: j.boss.name, twin_level: j.twin.level });
        try {
          sset(WHO_KEY, w);
          if (w === 'boss') sset(BOSS_KEY, JSON.stringify(input));
          else {
            const existing = peopleOf('self').find(p => p.date === input.birth && !p.name);
            savePerson({ ...existing, kind: 'self', date: input.birth, cal: input.cal, leap: input.leap,
              gender: input.gender, city: input.city, time: input.time || null, timeMode: input.time ? 'Y' : 'N' });
          }
        } catch { /* 저장이 막혀도 카드는 보여 준다 */ }

      }
    } catch {
      if (!silent && id === request.current) {
        if (example) setExampleError('예시를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        else setErr('카드를 만드는 중 문제가 생겼습니다. 잠시 후 다시 눌러 주세요.');
      }
    }
    finally { if (tick) clearInterval(tick); if (!silent && id === request.current) setBusy(false); }
  }

  // 로고로 돌아오면 저장 정보는 그대로 두고 첫 화면을 보여 준다.
  // 같은 페이지에서 누르면 문서 이동 없이 hashchange만 발생한다.
  useEffect(() => {
    if (embed) return;
    function showHome() {
      if (window.location.hash !== '#home') return;
      fromLogo.current = true;
      ++request.current;
      setRes(null); setActive(false); setSample(false); setExpanded(false);
      setBusy(false); setErr(''); setExampleError(''); setChoice('');
      setWho('me'); setPickDate(false); setF({ birth: '', cal: 'solar', leap: false });
      window.history.replaceState(window.history.state, '', '/');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (window.location.hash === '#home') showHome();
    window.addEventListener('hashchange', showHome);
    return () => window.removeEventListener('hashchange', showHome);
  }, [embed]);

  // 전에 넣은 생년월일이 이 기기에 있으면 입력 없이 카드를 먼저 보여 준다.
  useEffect(() => {
    if (fromLogo.current) return;
    try {
      migrateLegacy();
      // 마지막에 대표님 생일로 뽑았던 기기(입찰 담당자)는 그 카드를 되살린다.
      if (sget(WHO_KEY) === 'boss') {
        const b = JSON.parse(sget(BOSS_KEY) || 'null');
        if (b && /^\d{4}-\d{2}-\d{2}$/.test(b.birth)) {
          const input: Input = { birth: b.birth, city: koreaCity(b.city), gender: b.gender === 'M' || b.gender === 'F' ? b.gender : undefined, cal: b.cal === 'lunar' ? 'lunar' : 'solar', leap: !!b.leap, time: validBirthTime(b.time) ? b.time : '' };
          setWho('boss'); setF(input); if (!embed) void run(input, true, 'boss');
          return;
        }
      }
      const me = peopleOf('self')[0];
      if (me?.date && /^\d{4}-\d{2}-\d{2}$/.test(me.date)) {
        const input: Input = { birth: me.date, city: koreaCity(me.city), gender: me.gender, cal: me.cal === 'lunar' ? 'lunar' : 'solar', leap: !!me.leap, time: validBirthTime(me.time) ? me.time! : '' };
        setF(input); if (!embed) void run(input, true);
      }
    } catch { /* 저장소를 못 읽으면 빈 입력으로 시작 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const journey = useEntryJourney('home', res && active ? [f.birth, f.cal, f.leap, f.time, f.gender, f.city].join('|') : null);
  // 생년월일은 주소에 싣지 않는다. 누르는 순간 이 탭에만 적어 두고 표시(bp=1)만 붙인다(lib/birth-pass).
  const reportLink = (q: string) => res ? '/reading?' + new URLSearchParams({ cat: 'daepyo', bp: '1', from: 'home', q, ...(journey ? { j: journey.id } : {}) }).toString() : '';
  const bridge = reportLink(subjects[topic].focus);
  const onContinue = () => {
    passBirth({ birth: f.birth, time: f.time || undefined, city: f.time ? f.city : undefined, gender: f.gender, cal: f.cal, leap: f.cal === 'lunar' && f.leap });
    trackFunnel(journey, 'bridge_click');
    gaEvent('card_bridge', { place, who, topic: subjects[topic].focus });
  };
  const enc = encodeURIComponent;
  const boss = who === 'boss';
  const birthLabel = boss ? '대표님 생년월일' : '내 생년월일';

  const current = res && [
    { ...res.insights.topics[0], detail: res.insights.topics[2].body + ' 먼저 살펴볼 분야는 ‘' + res.boss.fit + '’입니다.' },
    { ...res.insights.topics[1], detail: res.insights.topics[1].basis },
    { ...res.contract, detail: res.contract.tip },
    { ...res.partner, detail: res.partner.tip },
  ][topic];
  function openForm() {
    ++request.current;
    setBusy(false); setErr(''); setExampleError(''); entry.current?.showModal();
  }
  function restart() {
    ++request.current;
    setRes(null); setActive(false); setSample(false); setExpanded(false); setErr('');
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
    setWho(next); setErr(''); setPickDate(false);
    setF({ birth: '', cal: 'solar', leap: false });
  }
  function changeBirth(birth: string) {
    setF(current => ({ ...current, birth }));
    setErr('');
  }

  async function share() {
    if (!res) return;
    await shareLink({
      title: boss ? '낙찰사주 · 우리 대표님 카드' : '낙찰사주 · 나의 대표 카드',
      text: boss
        ? `[낙찰사주] 대표님 생년월일로 뽑아 봤습니다. 오늘은 ${TODAY[res.today.tone]}, 대표 유형은 ${res.boss.name}로 나옵니다.`
        : `[낙찰사주] 제 대표 유형은 ${res.boss.name}, 거장 ${total}인 중에서는 ${res.twin.name} 쪽과 닮았다고 합니다. 대표님도 생년월일로 뽑아 보세요.`,
      url: `${location.origin}/`,
    });
    gaEvent('card_share', { place, who });
  }
  async function save() {
    if (!res) return;
    const blob = await drawCard(res, total, who); if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'nakchalsaju-card.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    gaEvent('card_save', { place, who });
  }

  const form = (
        <form className="bc-form" onSubmit={event => { event.preventDefault(); if (!busy) void run(f); }}>
          {!embed && <div className="tiger-form-title">
            <span>✿　낙찰사주</span>
            <h2 id={birthId + '-title'}>언제 태어나셨나요?</h2>
            <button type="button" aria-label="닫기" onClick={() => { ++request.current; setBusy(false); entry.current?.close(); }}>×</button>
          </div>}
          {head && <p className="bc-head"><b>{head.eye}</b><strong>{head.title}</strong><span>{head.sub}</span></p>}
          {busy ? <TigerLoader label={STEPS[step]} /> : <>
          <fieldset className="bc-form-controls" disabled={busy} aria-label="대표 카드 정보">
            <div className="bc-who" role="group" aria-label="누구의 카드인지">
              <button type="button" className={!boss ? 'on' : undefined} aria-pressed={!boss} onClick={() => switchPerson('me')}>내 생일로</button>
              <button type="button" className={boss ? 'on' : undefined} aria-pressed={boss} onClick={() => switchPerson('boss')}>우리 대표님 생일로</button>
            </div>
            <div className="bc-cal" role="group" aria-label="달력">
              <button type="button" className={f.cal === 'solar' ? 'on' : undefined} aria-pressed={f.cal === 'solar'} onClick={() => setF(s => ({ ...s, cal: 'solar', leap: false }))}>양력</button>
              <button type="button" className={f.cal === 'lunar' && !f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && !f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: false }))}>음력</button>
              <button type="button" className={f.cal === 'lunar' && f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: true }))}>음력 윤달</button>
            </div>
            <div className="bc-birth">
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
                <input className="bc-date-input" id={birthId} type="text" inputMode="numeric" placeholder="예시 19900315"
                  autoComplete={boss ? 'off' : 'bday'} value={f.birth.replace(/-/g, '')}
                  aria-invalid={err ? true : undefined} aria-describedby={err ? `${birthId}-error` : undefined}
                  onChange={event => {
                    const { digits, date } = readNumericBirth(event.target.value);
                    changeBirth(date || digits);
                  }} />
              )}
            </div>
            <label className="tiger-time">태어난 시간 (선택)
              <input type="time" value={f.time || ''} onChange={e => setF({ ...f, time: e.target.value, city: e.target.value ? f.city : undefined })} />
            </label>
            {f.time && <BirthCity city={f.city} onChange={value => setF({ ...f, city: value })} />}
            <div className="cycle-gender">
              <span>성별 (개인 대운을 볼 때 선택)</span>
              <div className="bc-cal" role="group" aria-label="대운 계산용 성별">
                {([undefined, 'M', 'F'] as const).map((g, i) =>
                  <button key={i} type="button" className={f.gender === g ? 'on' : undefined} aria-pressed={f.gender === g} onClick={() => setF({ ...f, gender: g })}>
                    {['선택 안 함', '남', '여'][i]}
                  </button>)}
              </div>
            </div>
          </fieldset>
          {err && <p className="bc-err" id={`${birthId}-error`} role="alert">{err}</p>}
          <button type="submit" className="bc-go">
            {boss ? '대표님 카드 무료로 보기' : '무료 풀이 보기'}
          </button>
          <p className="bc-assure">{boss ? '대표님 동의를 받고 입력해 주세요. 이 기기에 저장돼요.' : '시간은 몰라도 돼요. 다시 볼 수 있게 이 기기에 저장해요.'}</p>
          </>}
        </form>
  );
  return (
    <div className={embed ? 'bc embed' : 'bc'} id={embed ? undefined : 'card'}>
      {!res && (embed ? form : <div className="tiger-start">
        <img className="tiger-poster" src="/tiger/welcome.webp" alt="복호랑이와 까치" width="382" height="740" />
        <div className="tiger-controls">
          <div className="tiger-intro">
            <span>✿　복호랑이의 사업 사주</span>
            <h2>어떤 운이 궁금하세요?</h2>
            <p>내게 맞는 사업부터 계약 전에 확인할 조건까지.<br />생년월일로 네 가지 운을 무료로 풀어봐요.</p>
          </div>
          <div className="tiger-pick">
          <select value={choice} aria-label="궁금한 운세 선택" onChange={e => setChoice(e.target.value)}>
            <option value="">사업운 · 금전운 · 계약운 · 동업운</option>
            {subjects.map((x,i) => <option key={x.focus} value={i}>{x.title}</option>)}
          </select>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" stroke="currentColor" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <button id={birthId + '-start'} className="tiger-go" type="button" onClick={openForm}>{choice ? subjects[topic].title + ' 무료로 보기' : '내 운세 무료로 보기'} <span aria-hidden="true">→</span></button>
          <button type="button" className="tiger-link" disabled={busy} onClick={() => void run({ birth: '1980-08-04', time: '12:00', gender: 'M', cal: 'solar', leap: false }, false, 'me', true)}>
            {busy ? <TigerBusy>예시를 불러오는 중</TigerBusy> : '생년월일 없이 예시 보기'}
          </button>
          {exampleError && <p role="alert" className="bc-err">{exampleError}</p>}
        </div>
        <Link className="tiger-ceo" href="/ceo" onClick={() => gaEvent('founder_test_start', { place: 'home' })}>
          <TigerScene mood="match"/><span><small>국내외 사업가 {total}명 · 무료 테스트</small><b>내 사주는 누구와 닮았을까?</b></span><strong>→</strong>
        </Link>
        <dialog className="tiger-entry" aria-labelledby={birthId + '-title'} ref={entry} onCancel={() => { ++request.current; setBusy(false); setErr(''); }}>{form}</dialog>
      </div>)}
      {res && current && (
        <div className="bc-out" ref={out} tabIndex={-1}>
          <div className="tiger-result">
            <div className="tiger-identity">
              <p className="tiger-heading">{sample ? '예시 · 나의 대표 유형' : boss ? '우리 대표님의 유형' : '나의 대표 유형'}</p>
              <h2>{res.boss.name}</h2>
              <img src="/tiger/result.webp" width="382" height="177" alt="" />
              <div className="tiger-elements" role="group" aria-label="오행 분포">
                {res.insights.counts.map((n,i) => <span key={i} className={n === Math.max(...res.insights.counts) ? 'strongest' : ''}>{'목화토금수'[i]}<b>{n}</b></span>)}
              </div>
            </div>
            <div className="tiger-story">
              <div className="tiger-panel">
                <div className="tiger-tabs" role="group" aria-label="궁금한 주제">
                  {subjects.map((t,i) => <button type="button" key={t.focus} aria-pressed={topic === i} onClick={() => {setChoice(String(i)); setExpanded(false);}}>{t.title}</button>)}
                </div>
                <div className="tiger-flower" aria-hidden="true">✿</div>
                <div aria-live="polite"><h3 key={topic}>{current.question}</h3><p>{current.body}</p></div>
                <div hidden={!expanded} id={birthId + '-detail'}>
                  <h4>✿　조금 더 들여다보면</h4>
                  <p>{current.detail}</p>
                  <h4>✿　사주 원국</h4>
                  <p>{res.insights.pillars.map((v,i) => '년월일시'[i] + '주 ' + v).join(' · ')}</p>
                  <p>{res.insights.basis}</p>
                  {!sample && <div className="tiger-next">
                    <b><LuckyCoin />{subjects[topic].next}</b>
                    <p>대표 사주에서 맞춤 풀이 한 대목을 먼저 읽어보세요. 네 주제의 상세 사례는 한 리포트에 모두 담겨요.</p>
                    <Link className="tiger-follow" href={bridge} onClick={onContinue}>대표 사주 무료로 이어보기 →</Link>
                    <small>상세 전체 {CAT_INFO.daepyo.price.toLocaleString('ko-KR')}원 · 1회 결제</small>
                  </div>}
                </div>
              </div>
              <div className="tiger-actions">
                <button className="tiger-go" type="button" aria-expanded={expanded} aria-controls={birthId + '-detail'} onClick={() => {
                  setExpanded(!expanded);
                  if (!expanded) requestAnimationFrame(() => document.getElementById(birthId + '-detail')?.scrollIntoView({block:'nearest'}));
                }}>{expanded ? '상세 풀이 접기' : `${sample ? '예시' : boss ? '대표님' : '내'} ${subjects[topic].title} 더 보기 →`}</button>
                <button type="button" className="tiger-link" onClick={restart}>{sample ? '내 생년월일로 보기' : '다른 생년월일로 보기'}</button>
                {!sample && <a className="tiger-link" href={`#${birthId}-cycles`}>대운·연도별 풀이 ↓</a>}
              </div>
            </div>
          </div>
          <div id={birthId + '-cycles'}><OwnerRhythm rhythm={res.rhythm} />
            {!sample && <Link className="tiger-ceo" href={reportLink('card-growth')} onClick={() => {
              passBirth(f);
              trackFunnel(journey, 'bridge_click');
              gaEvent('card_bridge', { place, who, topic: 'card-growth' });
            }}>
              <TigerScene mood="read" /><span><small>대표 사주에 포함 · 무료 미리보기</small><b>앞으로 3년, 사람을 더 뽑아도 될까?</b></span><strong>→</strong>
            </Link>}
          </div>
          {sample ? <p className="bc-note">예시 명식으로 본 풀이입니다. 입력 정보는 저장되지 않습니다.</p> : <>
          <Link className="tiger-ceo" href="/ceo?bp=1" onClick={() => { passBirth(f); gaEvent('founder_test_start', { place: 'result' }); }}>
            <TigerScene mood="celebrate"/><span><small>나와 사주가 닮은 사업가 3인</small><b>{res.twin.name} 말고 또 누구?</b></span><strong>→</strong>
          </Link>
          <a className="tiger-link" href={`#${birthId}-flow`}>입찰 일정 보기 ↓</a>
          <div className="bc-card">
            <p className="bc-me"><b style={{ background: EL_HEX[res.el] }}>{res.pills}</b>{res.ilgan.name} 일간 · {res.ilgan.image}</p>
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
              <b style={{ background: EL_HEX[res.twin.el] }}>{res.twin.pills}</b>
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
            <div className="bc-flow" id={`${birthId}-flow`}>
            <p className="bc-k">{boss ? '우리 대표님의 지금 흐름' : '지금 내 흐름'}</p>
            <Link className="bc-row" href={`/today/${enc(res.ilgan.slug)}`}>
              <span><em>오늘 {res.today.label} · 일진 {res.today.ganji}</em><strong className={'t-' + res.today.tone}>{TODAY[res.today.tone]}</strong><small>{res.today.line}{res.week ? ' ' + weekLine(res.week) : ''}</small></span>
              <i aria-hidden="true">→</i>
            </Link>
            {res.days && res.days.length > 0 && <BidPlanner days={res.days} today={res.days[0].ymd} place={place} onCompare={() => passBirth({ birth: f.birth, time: f.time || undefined, city: f.time ? f.city : undefined, gender: f.gender, cal: f.cal, leap: f.cal === 'lunar' && f.leap })} />}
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

          <div className="bc-next">
          <Link className="bc-go" href={bridge} onClick={onContinue}>{subjects[topic].title} · 대표 사주 리포트 보기</Link>
          <p className="bc-assure">기본 풀이 무료 · 상세 리포트 {CAT_INFO.daepyo.price.toLocaleString('ko-KR')}원</p>
          <div className="bc-acts">
            <button type="button" onClick={share}>{boss ? '대표님께 보내기' : '카드 공유'}</button>
            <button type="button" onClick={save}>이미지로 저장</button>
            <button type="button" onClick={restart}>다른 생일로 보기</button>
          </div>
          </div>
          <p className="bc-note">전통 명리로 살핀 참고 정보입니다. 실제 낙찰이나 수익을 예측하지 않습니다. 거장은 공개된 출생일 기준입니다.</p></>}
        </div>
      )}
    </div>
  );
}
