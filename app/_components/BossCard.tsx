'use client';
// 홈 '대표 카드'(2026-11-30). 생년월일 하나로 닮은 거장·대표 유형·오늘·내년을 한 장에 보여 준다.
// 한 번 뽑은 기기에서는 다음 방문 때 입력 없이 카드가 먼저 뜬다. 오늘 줄이 날마다 바뀌어서 다시 올 이유가 된다.
// 2026-12-01: 읽는 사람을 입찰하는 대표와 입찰 담당자로 좁혔다. 그래서 카드 맨 위에 '지금 흐름'(오늘·앞으로 7일·지금 달)을 두고,
// 말도 투찰 화면과 같은 '넣기 편한 날'로 되돌렸다. 담당자가 대표님 생일로 뽑는 길(who='boss')도 열었다.
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { useEntryJourney } from '@/app/_components/FunnelObserver';
import { trackFunnel } from '@/lib/funnel-client';
import { birthDateError } from '@/lib/reading-input';
import { migrateLegacy, peopleOf, savePerson } from '@/lib/people';
import { shareLink } from '@/lib/share-client';
import { EL_HEX } from '@/lib/preview';
import { gaEvent } from '@/lib/ga';
import { passBirth } from '@/lib/birth-pass';
import BidPlanner from '@/app/_components/BidPlanner';
import type { WinDay } from '@/lib/bid-window';
import './boss-card.css';

type Tone = 'go' | 'mid' | 'hold';
type Card = {
  ilgan: { slug: string; name: string; hanja: string; image: string };
  pills: string; el: number;
  boss: { group: string; name: string; one: string; fit: string; strong: string; watch: string; passed: number; verdict: string; signals: { title: string; ok: boolean }[]; second: string | null };
  twin: { name: string; en: string; co: string; slug: string; pills: string; el: number; level: 'twin' | 'near' | 'none'; count: number; matched: string[]; story: string };
  twinKr?: { name: string; co: string; slug: string; count: number } | null;
  days?: WinDay[];
  today: { label: string; ganji: string; tone: Tone; star: string; line: string };
  week: { label: string; tone: Tone; isToday: boolean } | null;
  month: { from: string; to: string; ganji: string; tone: Tone; head: string; nextGo: { from: string; head: string } | null } | null;
  year: { year: number; ganjiKo: string; name: string; star: string; head: string; go: number; hold: number; firstGo: string | null; start: string | null };
};
type Input = { birth: string; cal: 'solar' | 'lunar'; leap: boolean };
type Who = 'me' | 'boss';
// 담당자가 대표님 생일로 뽑은 카드는 '내 생일' 저장소(people)에 넣지 않는다. 넣으면 다른 화면이 담당자 본인 생일로 안다.
const WHO_KEY = 'nv:card:who', BOSS_KEY = 'nv:card:boss';

const LEVEL = { twin: '닮은 사주', near: '가까운 사주', none: '결이 비슷한 사주' } as const;
// 투찰 화면(/today)과 같은 계산, 같은 말(lib/ilgan TONE_LABEL).
const TODAY: Record<Tone, string> = { go: '넣기 편한 날', mid: '보통인 날', hold: '미루는 편이 나은 날' };
const steps = (total: number) => ['여섯 글자를 세우는 중', '오늘과 이번 달 흐름을 보는 중', `거장 ${total}인과 견주는 중`];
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
  try { await (document as any).fonts?.ready; } catch { /* 글꼴을 못 기다려도 그린다 */ }
  const sans = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  ['#2e8b57', '#b5402f', '#b58a2f', '#6b7280', '#2e5aa8'].forEach((h, i) => { x.fillStyle = h; x.fillRect(i * W / 5, 0, W / 5, 14); });
  const L = 84;
  x.fillStyle = '#0b6b57'; x.font = `700 34px ${sans}`; x.fillText(who === 'boss' ? '우리 대표님 카드' : '나의 대표 카드', L, 120);
  x.fillStyle = '#58616a'; x.font = `600 30px ${sans}`; x.textAlign = 'right'; x.fillText('낙찰사주', W - L, 120); x.textAlign = 'left';
  x.fillStyle = '#58616a'; x.font = `600 34px ${sans}`; x.fillText(`${c.pills} 일주 · ${c.ilgan.name} 일간 · ${c.ilgan.image}`, L, 220);
  x.fillStyle = '#1e2124'; x.font = `800 104px ${sans}`; x.fillText(c.boss.name, L, 350);
  x.fillStyle = '#3a3f47'; x.font = `500 36px ${sans}`;
  const words = c.boss.one.split(' '); let line = '', y = 430;
  for (const w of words) { if (x.measureText(line + w).width > W - L * 2) { x.fillText(line.trim(), L, y); y += 54; line = ''; } line += w + ' '; }
  x.fillText(line.trim(), L, y);
  // 닮은 거장
  const top = y + 70, bh = 260;
  x.fillStyle = '#f4f5f7'; roundRect(x, L, top, W - L * 2, bh, 28); x.fill();
  x.fillStyle = EL_HEX[c.twin.el] || '#6b7280'; roundRect(x, L + 40, top + 40, 180, 180, 26); x.fill();
  x.fillStyle = '#fff'; x.font = `800 80px ${sans}`; x.textAlign = 'center'; x.fillText(c.twin.pills, L + 130, top + 158); x.textAlign = 'left';
  const tx = L + 264;
  x.fillStyle = '#0b6b57'; x.font = `700 30px ${sans}`; x.fillText(`거장 ${total}인 중 ${LEVEL[c.twin.level]}`, tx, top + 76);
  x.fillStyle = '#1e2124'; x.font = `800 64px ${sans}`; x.fillText(c.twin.name, tx, top + 150);
  x.fillStyle = '#58616a'; x.font = `600 30px ${sans}`; x.fillText(c.twin.co + (c.twin.count ? ` · 겹치는 부호 ${c.twin.count}가지` : ''), tx, top + 200);
  // 오늘·지금 달·내년
  let ry = top + bh + 64;
  const row = (k: string, v: string) => {
    x.fillStyle = '#58616a'; x.font = `700 30px ${sans}`; x.fillText(k, L, ry);
    x.fillStyle = '#1e2124'; x.font = `700 38px ${sans}`; x.fillText(v, L, ry + 50); ry += 106;
  };
  row(`오늘 ${c.today.label}`, TODAY[c.today.tone]);
  if (c.month) row(`지금 달 ${c.month.from}부터`, c.month.head);
  row(`${c.year.year}년 ${c.year.ganjiKo}년`, c.year.head);
  x.fillStyle = '#e6e8ea'; x.fillRect(L, H - 178, W - L * 2, 2);
  x.font = `800 38px ${sans}`;
  x.fillStyle = '#1e2124'; x.fillText('입찰하는 대표의 카드, 생년월일로 뽑기', L, H - 112);
  x.fillStyle = '#58616a'; x.font = `500 28px ${sans}`; x.fillText('nakchalsaju.com · 명리 기반 참고 정보', L, H - 64);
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
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [active, setActive] = useState(false);   // 이번 방문에서 직접 뽑았는가(되살린 카드는 유입으로 세지 않는다)
  const out = useRef<HTMLDivElement>(null);

  async function run(input: Input, silent = false, w: Who = who) {
    setErr('');
    const bad = !silent && !pickDate && input.birth.length < 10
      ? '생년월일을 숫자 8자리로 입력해 주세요.'
      : birthDateError(input.birth, input.cal, input.leap);
    if (bad) { if (!silent) setErr(bad); return; }
    if (!silent) { setBusy(true); setStep(0); }
    const tick = silent ? null : setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 600);
    try {
      const wait = silent ? null : new Promise(r => setTimeout(r, 1800));
      const r = await fetch('/api/card', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
      if (!r.ok) throw new Error();
      const j = await r.json() as Card;
      await wait;
      setRes(j); setActive(!silent);
      if (!silent) {
        gaEvent('card_generate', { place, who: w, boss_type: j.boss.name, twin_level: j.twin.level });
        try {
          localStorage.setItem(WHO_KEY, w);
          if (w === 'boss') localStorage.setItem(BOSS_KEY, JSON.stringify(input));
          else if (!peopleOf('self').some(p => p.date === input.birth)) savePerson({ kind: 'self', date: input.birth, cal: input.cal, leap: input.leap, timeMode: 'N' });
        } catch { /* 저장이 막혀도 카드는 보여 준다 */ }
        setTimeout(() => out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      }
    } catch { if (!silent) setErr('카드를 만드는 중 문제가 생겼습니다. 잠시 후 다시 눌러 주세요.'); }
    finally { if (tick) clearInterval(tick); if (!silent) setBusy(false); }
  }

  // 전에 넣은 생년월일이 이 기기에 있으면 입력 없이 카드를 먼저 보여 준다.
  useEffect(() => {
    try {
      migrateLegacy();
      // 마지막에 대표님 생일로 뽑았던 기기(입찰 담당자)는 그 카드를 되살린다.
      if (localStorage.getItem(WHO_KEY) === 'boss') {
        const b = JSON.parse(localStorage.getItem(BOSS_KEY) || 'null');
        if (b && /^\d{4}-\d{2}-\d{2}$/.test(b.birth)) {
          const input: Input = { birth: b.birth, cal: b.cal === 'lunar' ? 'lunar' : 'solar', leap: !!b.leap };
          setWho('boss'); setF(input); if (!embed) void run(input, true, 'boss');
          return;
        }
      }
      const me = peopleOf('self')[0];
      if (me?.date && /^\d{4}-\d{2}-\d{2}$/.test(me.date)) {
        const input: Input = { birth: me.date, cal: me.cal === 'lunar' ? 'lunar' : 'solar', leap: !!me.leap };
        setF(input); if (!embed) void run(input, true);
      }
    } catch { /* 저장소를 못 읽으면 빈 입력으로 시작 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const journey = useEntryJourney('home', res && active ? [f.birth, f.cal, f.leap].join('|') : null);
  // 생년월일은 주소에 싣지 않는다. 누르는 순간 이 탭에만 적어 두고 표시(bp=1)만 붙인다(lib/birth-pass).
  const bridge = res ? '/reading?' + new URLSearchParams({ cat: 'daepyo', bp: '1', from: 'home', q: res.boss.group, ...(journey ? { j: journey.id } : {}) }).toString() : '';
  const enc = encodeURIComponent;
  const boss = who === 'boss';
  const birthLabel = boss ? '대표님 생년월일' : '내 생년월일';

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
        : `[낙찰사주] 오늘 저는 ${TODAY[res.today.tone]}로 나옵니다. 대표 유형은 ${res.boss.name}, 거장 ${total}인 중에서는 ${res.twin.name} 쪽과 닮았다고 합니다. 대표님도 생년월일로 뽑아 보세요.`,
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

  return (
    <div className={embed ? 'bc embed' : 'bc'} id={embed ? undefined : 'card'}>
      {!res && (
        <form className="bc-form" onSubmit={event => { event.preventDefault(); if (!busy) void run(f); }}>
          {head && <p className="bc-head"><b>{head.eye}</b><strong>{head.title}</strong><span>{head.sub}</span></p>}
          <fieldset className="bc-form-controls" disabled={busy} aria-label="대표 카드 정보">
            <div className="bc-who" role="group" aria-label="누구의 카드인지">
              <button type="button" className={!boss ? 'on' : undefined} aria-pressed={!boss} onClick={() => setWho('me')}>내 생일로</button>
              <button type="button" className={boss ? 'on' : undefined} aria-pressed={boss} onClick={() => setWho('boss')}>우리 대표님 생일로</button>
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
                    const digits = event.target.value.normalize('NFKC').replace(/\D/g, '').slice(0, 8);
                    changeBirth(digits.length === 8 ? `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}` : digits);
                  }} />
              )}
            </div>
          </fieldset>
          {err && <p className="bc-err" id={`${birthId}-error`} role="alert">{err}</p>}
          <button type="submit" className="bc-go" disabled={busy} aria-busy={busy}>
            {busy ? STEPS[step] : boss ? '대표님 카드 무료로 보기' : '내 대표 카드 무료로 보기'}
          </button>
          <p className="bc-assure">{boss ? '카드를 만든 뒤 대표님께 보낼 수 있어요.' : '회원가입과 태어난 시간 입력이 필요 없어요.'}</p>
        </form>
      )}

      {res && (
        <div className="bc-out" ref={out} aria-live="polite">
          <div className="bc-card">
            <div className="bc-band" aria-hidden="true" />
            <p className="bc-me"><b style={{ background: EL_HEX[res.el] }}>{res.pills}</b>{res.ilgan.name} 일간 · {res.ilgan.image}</p>
            <div className="bc-flow">
            <p className="bc-k">{boss ? '우리 대표님의 지금 흐름' : '지금 내 흐름'}</p>
            <Link className="bc-row" href={`/today/${enc(res.ilgan.slug)}`}>
              <span><em>오늘 {res.today.label} · 일진 {res.today.ganji}</em><strong className={'t-' + res.today.tone}>{TODAY[res.today.tone]}</strong><small>{res.today.line}{res.week ? ' ' + weekLine(res.week) : ''}</small></span>
              <i aria-hidden="true">→</i>
            </Link>
            {res.days && res.days.length > 0 && <BidPlanner days={res.days} today={res.days[0].ymd} place={place} onCompare={() => passBirth({ birth: f.birth, cal: f.cal, leap: f.cal === 'lunar' && f.leap })} />}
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
            <div className="bc-is">
            <p className="bc-k bc-k2">{boss ? '우리 대표님은' : '나의 대표 유형'}</p>
            <h2 className="bc-type">{res.boss.name}</h2>
            <p className="bc-one">{res.boss.one}</p>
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
          </div>

          <div className="bc-next">
          <Link className="bc-go" href={bridge} onClick={() => { passBirth({ birth: f.birth, cal: f.cal, leap: f.cal === 'lunar' && f.leap }); trackFunnel(journey, 'bridge_click'); gaEvent('card_bridge', { place, who }); }}>{boss ? '대표님 강점과 주의점 자세히 보기' : '내 강점과 주의점 자세히 보기'}</Link>
          <p className="bc-assure">대표 사주 무료 결과부터 확인 · 생년월일이 이어집니다</p>
          <div className="bc-acts">
            <button type="button" onClick={share}>{boss ? '대표님께 보내기' : '카드 공유'}</button>
            <button type="button" onClick={save}>이미지로 저장</button>
            <button type="button" onClick={() => { setRes(null); setActive(false); setPickDate(false); setF({ birth: '', cal: 'solar', leap: false }); }}>다른 생일로 보기</button>
          </div>
          </div>
          <p className="bc-note">일간과 여섯 글자로 본 명리 기반 참고 정보입니다. 날과 달의 흐름은 택일 신호이며 낙찰을 약속하지 않습니다. 태어난 시간은 넣지 않았습니다. 거장은 공개된 출생일 기준입니다.</p>
        </div>
      )}
    </div>
  );
}
