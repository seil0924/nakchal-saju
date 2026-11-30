'use client';
// 홈 '대표 카드'(2026-11-30). 생년월일 하나로 닮은 거장·대표 유형·오늘·내년을 한 장에 보여 준다.
// 한 번 뽑은 기기에서는 다음 방문 때 입력 없이 카드가 먼저 뜬다. 오늘 줄이 날마다 바뀌어서 다시 올 이유가 된다.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { useEntryJourney } from '@/app/_components/FunnelObserver';
import { trackFunnel } from '@/lib/funnel-client';
import { birthDateError } from '@/lib/reading-input';
import { migrateLegacy, peopleOf, savePerson } from '@/lib/people';
import { shareLink } from '@/lib/share-client';
import { EL_HEX } from '@/lib/preview';
import { gaEvent } from '@/lib/ga';
import './boss-card.css';

type Tone = 'go' | 'mid' | 'hold';
type Card = {
  ilgan: { slug: string; name: string; hanja: string; image: string };
  pills: string; el: number;
  boss: { group: string; name: string; one: string; fit: string; strong: string; watch: string; passed: number; verdict: string; signals: { title: string; ok: boolean }[]; second: string | null };
  twin: { name: string; en: string; co: string; slug: string; pills: string; el: number; level: 'twin' | 'near' | 'none'; count: number; matched: string[]; story: string };
  today: { label: string; ganji: string; tone: Tone; star: string; line: string };
  year: { year: number; ganjiKo: string; name: string; star: string; head: string; go: number; hold: number; firstGo: string | null };
};
type Input = { birth: string; cal: 'solar' | 'lunar'; leap: boolean };

const LEVEL = { twin: '닮은 사주', near: '가까운 사주', none: '결이 비슷한 사주' } as const;
// 투찰 화면의 '넣기 편한 날'과 같은 계산이지만, 여기서는 입찰을 안 하는 대표도 읽으므로 일반 말로 옮긴다.
const TODAY: Record<Tone, string> = { go: '밀고 나가도 좋은 날', mid: '평소대로 가는 날', hold: '큰 결정은 하루 미루는 날' };
const steps = (total: number) => ['여섯 글자를 세우는 중', `거장 ${total}인과 견주는 중`, '대표 유형을 가리는 중'];

function roundRect(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r);
  x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
}

// 저장용 세로 카드(1080x1350). 화면 카드와 같은 내용, 밝은 바탕.
async function drawCard(c: Card, total: number): Promise<Blob | null> {
  const W = 1080, H = 1350, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); if (!x) return null;
  try { await (document as any).fonts?.ready; } catch { /* 글꼴을 못 기다려도 그린다 */ }
  const sans = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  ['#2e8b57', '#b5402f', '#b58a2f', '#6b7280', '#2e5aa8'].forEach((h, i) => { x.fillStyle = h; x.fillRect(i * W / 5, 0, W / 5, 14); });
  const L = 84;
  x.fillStyle = '#2f56c4'; x.font = `700 34px ${sans}`; x.fillText('나의 대표 카드', L, 120);
  x.fillStyle = '#58616a'; x.font = `600 30px ${sans}`; x.textAlign = 'right'; x.fillText('낙찰사주', W - L, 120); x.textAlign = 'left';
  x.fillStyle = '#58616a'; x.font = `600 34px ${sans}`; x.fillText(`${c.pills} 일주 · ${c.ilgan.name} 일간 · ${c.ilgan.image}`, L, 220);
  x.fillStyle = '#1e2124'; x.font = `800 104px ${sans}`; x.fillText(c.boss.name, L, 350);
  x.fillStyle = '#3a3f47'; x.font = `500 36px ${sans}`;
  const words = c.boss.one.split(' '); let line = '', y = 430;
  for (const w of words) { if (x.measureText(line + w).width > W - L * 2) { x.fillText(line.trim(), L, y); y += 54; line = ''; } line += w + ' '; }
  x.fillText(line.trim(), L, y);
  // 닮은 거장
  const top = y + 80, bh = 300;
  x.fillStyle = '#f4f5f7'; roundRect(x, L, top, W - L * 2, bh, 28); x.fill();
  x.fillStyle = EL_HEX[c.twin.el] || '#6b7280'; roundRect(x, L + 40, top + 50, 200, 200, 26); x.fill();
  x.fillStyle = '#fff'; x.font = `800 88px ${sans}`; x.textAlign = 'center'; x.fillText(c.twin.pills, L + 140, top + 182); x.textAlign = 'left';
  const tx = L + 284;
  x.fillStyle = '#2f56c4'; x.font = `700 30px ${sans}`; x.fillText(`거장 ${total}인 중 ${LEVEL[c.twin.level]}`, tx, top + 86);
  x.fillStyle = '#1e2124'; x.font = `800 64px ${sans}`; x.fillText(c.twin.name, tx, top + 166);
  x.fillStyle = '#58616a'; x.font = `600 30px ${sans}`; x.fillText(c.twin.co, tx, top + 216);
  if (c.twin.count) x.fillText(`겹치는 부호 ${c.twin.count}가지`, tx, top + 260);
  // 오늘·내년
  let ry = top + bh + 90;
  const row = (k: string, v: string) => {
    x.fillStyle = '#58616a'; x.font = `700 30px ${sans}`; x.fillText(k, L, ry);
    x.fillStyle = '#1e2124'; x.font = `700 38px ${sans}`; x.fillText(v, L, ry + 54); ry += 130;
  };
  row(`오늘 ${c.today.label}`, TODAY[c.today.tone]);
  row(`${c.year.year}년 ${c.year.ganjiKo}년`, c.year.head);
  x.fillStyle = '#1e2124'; x.font = `800 38px ${sans}`; x.fillText('생년월일로 내 대표 카드 뽑기', L, H - 130);
  x.fillStyle = '#58616a'; x.font = `500 28px ${sans}`; x.fillText('nakchalsaju.com · 명리 기반 참고 정보', L, H - 80);
  return await new Promise<Blob | null>(r => cv.toBlob(b => r(b), 'image/png', 0.95));
}

// place: 어느 화면에 놓였는가(GA 에 남긴다). head 를 주면 본문에 끼우는 모양이 되고, 제목이 카드 안에 들어간다.
// 본문에서는 되살린 카드를 먼저 펼치지 않는다. 글을 읽으러 온 사람 앞에 긴 카드가 끼어들면 방해가 된다. 날짜만 채워 둔다.
export default function BossCard({ total, place = 'home', head }: { total: number; place?: string; head?: { eye: string; title: string; sub: string } }) {
  const embed = !!head;
  const STEPS = steps(total);
  const [f, setF] = useState<Input>({ birth: '', cal: 'solar', leap: false });
  const [res, setRes] = useState<Card | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [active, setActive] = useState(false);   // 이번 방문에서 직접 뽑았는가(되살린 카드는 유입으로 세지 않는다)
  const out = useRef<HTMLDivElement>(null);

  async function run(input: Input, silent = false) {
    setErr('');
    const bad = birthDateError(input.birth, input.cal, input.leap);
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
        gaEvent('card_generate', { place, boss_type: j.boss.name, twin_level: j.twin.level });
        try { if (!peopleOf('self').some(p => p.date === input.birth)) savePerson({ kind: 'self', date: input.birth, cal: input.cal, leap: input.leap, timeMode: 'N' }); } catch { /* 저장이 막혀도 카드는 보여 준다 */ }
        setTimeout(() => out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      }
    } catch { if (!silent) setErr('카드를 만드는 중 문제가 생겼습니다. 잠시 후 다시 눌러 주세요.'); }
    finally { if (tick) clearInterval(tick); if (!silent) setBusy(false); }
  }

  // 전에 넣은 생년월일이 이 기기에 있으면 입력 없이 카드를 먼저 보여 준다.
  useEffect(() => {
    try {
      migrateLegacy();
      const me = peopleOf('self')[0];
      if (me?.date && /^\d{4}-\d{2}-\d{2}$/.test(me.date)) {
        const input: Input = { birth: me.date, cal: me.cal === 'lunar' ? 'lunar' : 'solar', leap: !!me.leap };
        setF(input); if (!embed) void run(input, true);
      }
    } catch { /* 저장소를 못 읽으면 빈 입력으로 시작 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const journey = useEntryJourney('home', res && active ? [f.birth, f.cal, f.leap].join('|') : null);
  const q = { b: f.birth, cal: f.cal, leap: f.cal === 'lunar' && f.leap ? '1' : '0' };
  const bridge = res ? '/reading?' + new URLSearchParams({ cat: 'daepyo', ...q, from: 'home', q: res.boss.group, ...(journey ? { j: journey.id } : {}) }).toString() : '';
  const enc = encodeURIComponent;

  async function share() {
    if (!res) return;
    await shareLink({
      title: '낙찰사주 · 나의 대표 카드',
      text: `[낙찰사주] 저는 ${res.boss.name}, 거장 ${total}인 중에서는 ${res.twin.name} 쪽과 닮았다고 나옵니다. 대표님도 생년월일로 뽑아 보세요.`,
      url: `${location.origin}/`,
    });
    gaEvent('card_share', { place });
  }
  async function save() {
    if (!res) return;
    const blob = await drawCard(res, total); if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'nakchalsaju-card.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    gaEvent('card_save', { place });
  }

  return (
    <div className={embed ? 'bc embed' : 'bc'} id={embed ? undefined : 'card'}>
      {!res && (
        <div className="bc-form">
          {head && <p className="bc-head"><b>{head.eye}</b><strong>{head.title}</strong><span>{head.sub}</span></p>}
          <div className="bc-cal" role="group" aria-label="달력">
            <button type="button" className={f.cal === 'solar' ? 'on' : undefined} aria-pressed={f.cal === 'solar'} onClick={() => setF(s => ({ ...s, cal: 'solar', leap: false }))}>양력</button>
            <button type="button" className={f.cal === 'lunar' && !f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && !f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: false }))}>음력</button>
            <button type="button" className={f.cal === 'lunar' && f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: true }))}>음력 윤달</button>
          </div>
          <DateSelect value={f.birth} onChange={v => setF(s => ({ ...s, birth: v }))} cal={f.cal} leap={f.leap} />
          <button type="button" className="bc-go" onClick={() => run(f)} disabled={busy} aria-busy={busy}>
            {busy ? STEPS[step] : '내 대표 카드 뽑기'}
          </button>
          {err && <p className="bc-err" role="alert">{err}</p>}
          <p className="bc-assure">회원가입 없이 30초 · 무료 · 태어난 시간은 몰라도 됩니다</p>
        </div>
      )}

      {res && (
        <div className="bc-out" ref={out} aria-live="polite">
          <div className="bc-card">
            <div className="bc-band" aria-hidden="true" />
            <p className="bc-me"><b style={{ background: EL_HEX[res.el] }}>{res.pills}</b>{res.ilgan.name} 일간 · {res.ilgan.image}</p>
            <p className="bc-k">대표가 된다면</p>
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

            <Link className="bc-row" href={`/today/${enc(res.ilgan.slug)}`}>
              <span><em>오늘 {res.today.label} · 일진 {res.today.ganji}</em><strong className={'t-' + res.today.tone}>{TODAY[res.today.tone]}</strong><small>{res.today.line}</small></span>
              <i aria-hidden="true">→</i>
            </Link>
            <Link className="bc-row" href={`/saeobunse/${res.year.year}/${enc(res.ilgan.slug)}`}>
              <span><em>{res.year.year}년 {res.year.ganjiKo}년</em><strong>{res.year.head}</strong><small>열두 달 중 움직일 달 {res.year.go}번, 조심할 달 {res.year.hold}번{res.year.firstGo ? ` · 첫 움직일 달은 ${res.year.firstGo}` : ''}</small></span>
              <i aria-hidden="true">→</i>
            </Link>
          </div>

          <Link className="bc-go" href={bridge} onClick={() => { trackFunnel(journey, 'bridge_click'); gaEvent('card_bridge', { place }); }}>내 강점과 주의점 자세히 보기</Link>
          <p className="bc-assure">대표 사주 무료 결과부터 확인 · 생년월일이 이어집니다</p>
          <div className="bc-acts">
            <button type="button" onClick={share}>카드 공유</button>
            <button type="button" onClick={save}>이미지로 저장</button>
            <button type="button" onClick={() => { setRes(null); setActive(false); setF({ birth: '', cal: 'solar', leap: false }); }}>다른 생일로 보기</button>
          </div>
          <p className="bc-note">일간과 여섯 글자로 본 명리 기반 참고 정보입니다. 태어난 시간은 넣지 않았습니다. 거장은 공개된 출생일 기준입니다.</p>
        </div>
      )}
    </div>
  );
}
