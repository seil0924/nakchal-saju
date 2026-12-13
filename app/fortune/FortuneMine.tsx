'use client';
import SavedBirth from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
// 내 생년월일로 보는 운세(2026-12-08, 기획서 11·12·13번). 공개 운세는 일간만 보고, 여기서는 내 일지와의 관계까지 본다.
// 이 화면에서만 계산한다. 생년월일을 서버로 보내지 않고 주소에도 싣지 않는다.
// 이 기기에 저장해 둔 생년월일이 있으면 확인 후 사용하고, 없으면 그 자리에서 받는다(이 방문 동안만 쓴다).
import { TigerBusy } from '@/app/_components/TigerMotion';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { chartFromInput } from '@/lib/preview';
import { ILGAN } from '@/lib/ilgan';
import { ZHI_KO } from '@/lib/siksin';
import { dayRead, daysFrom, addDays, dayPillar, branchTie, monthRead, yearRead, AREA_KO } from '@/lib/fortune';
import { birthDateError, type Calendar } from '@/lib/reading-input';
import { kstYmd } from '@/lib/kst';
import { gaEvent } from '@/lib/ga';

type Me = { city?: string; birth: string; cal: Calendar; leap: boolean; time: string | null; saved: boolean };
type Props = { mode: 'day'; today: string } | { mode: 'year'; year: number; today: string };

export default function FortuneMine(props: Props) {
  const [save, setSave] = useState(false);
  const [manual, setManual] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [f, setF] = useState<{ birth: string; cal: Calendar; leap: boolean }>({ birth: '', cal: 'solar', leap: false });
  const [err, setErr] = useState('');
  const [today, setToday] = useState(props.today);
  const [ready, setReady] = useState(false);
  const started = useRef(false);
  const service = props.mode === 'day' ? 'fortune_today' : 'fortune_year';

  useEffect(() => {
    // 서버가 구운 날짜는 최대 5분 늦을 수 있다. 붙은 뒤 한국 날짜로 맞춘다.
    setToday(kstYmd());
    setReady(true);
  }, []);

  // 시각이 있으면 진태양시로 일주가 전날이 될 수 있어 같이 넣는다(만세력과 같은 일주가 나오게).
  const chart = useMemo(() => (me ? chartFromInput(me.birth, me.time, me.cal, me.leap, me.city) : null), [me]);

  function run() {
    if (!started.current) { started.current = true; gaEvent('service_start', { service }); }
    const bad = birthDateError(f.birth, f.cal, f.cal === 'lunar' && f.leap);
    if (bad) { setErr(bad); return; }
    if (save) rememberBirth(f, true);
    setErr(''); setMe({ birth: f.birth, cal: f.cal, leap: f.cal === 'lunar' && f.leap, time: null, saved: false });
    gaEvent('service_complete', { service, calendar: f.cal, saved_profile: false });
  }
  useEffect(() => { if (me?.saved) gaEvent('service_complete', { service, calendar: me.cal, saved_profile: true }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [me?.saved]);

  if (!ready) return <div className="ft-mine"><TigerBusy>내 운세 준비 중</TigerBusy></div>;

  if (!me || !chart) {
    return (
      <div className="ft-mine">
        <h2 className="ft-h">내 생년월일로 보기</h2>
        <p className="ft-sub">일간과 일지를 찾아 {props.mode === 'day' ? '오늘, 내일, 이번 주, 이번 달' : `${props.year}년 한 해와 열두 달`}을 보여 드립니다.</p>
        <SavedBirth skip={manual || !!f.birth} action="이 정보로 보기" onUse={p => setMe({ ...p, time: p.time || null, saved: true })}>
        <div className="ft-seg" role="group" aria-label="달력">
          <button type="button" className={f.cal === 'solar' ? 'on' : undefined} aria-pressed={f.cal === 'solar'} onClick={() => setF(s => ({ ...s, cal: 'solar', leap: false }))}>양력</button>
          <button type="button" className={f.cal === 'lunar' && !f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && !f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: false }))}>음력</button>
          <button type="button" className={f.cal === 'lunar' && f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: true }))}>음력 윤달</button>
        </div>
        <DateSelect value={f.birth} onChange={b => { setErr(''); setF(s => ({ ...s, birth: b })); }} cal={f.cal} leap={f.leap} yearFrom={1920} yearTo={Number(today.slice(0, 4))} />
        <label className="ft-cap"><input type="checkbox" checked={save} onChange={e => setSave(e.target.checked)} /> 다음에도 쓸 수 있게 내 생일 저장</label>
        <button type="button" className="ft-go" onClick={run}>내 운세 보기</button>
        {err && <p className="ft-err" role="alert">{err}</p>}
        </SavedBirth>
        <p className="ft-cap">가입 없이 무료입니다. 이 화면에서만 계산하고 생년월일을 서버로 보내지 않습니다.</p>
      </div>
    );
  }

  const il = ILGAN[chart.dGan];
  const who = (
    <p className="ft-who">
      <span>내 일간 <b>{il.ko}{il.el}</b> · 일지 <b>{ZHI_KO[chart.dZhi]}</b>{me.saved ? ' · 이 기기에 저장한 생년월일' : ''}</span>
      <button type="button" onClick={() => { setSave(false); setManual(true); setMe(null); setF({ birth: '', cal: 'solar', leap: false }); }}>다른 생일로 보기</button>
    </p>
  );

  if (props.mode === 'year') {
    const y = yearRead(chart.dGan, props.year);
    const tie = branchTie(chart.dZhi, ((props.year - 4) % 12 + 12) % 12, 'year');
    return (
      <div className="ft-mine" aria-live="polite">
        <h2 className="ft-h">내 {props.year}년</h2>
        {who}
        <div className="ft-card">
          <p className="ft-k">{y.year}년 {y.ganjiKo}년 · {y.start} 입춘부터 · {y.stemStar}의 해</p>
          <p className="ft-big">{y.head}</p>
          <p>{y.body}</p>
          <p className="ft-line">{y.branchLine}</p>
          {tie && <p className="ft-note">{tie.line}</p>}
          <p className="ft-ask"><b>스스로 물어볼 것</b>{y.ask}</p>
        </div>
        <ol className="ft-months">
          {y.months.map(m => <li key={m.from}><span>{m.from}부터<small>{m.ganjiKo}월 · {m.star}</small></span><b>{m.head}</b></li>)}
        </ol>
        <p className="ft-cap">일간과 일지로 본 풀이입니다. 여덟 글자 전체는 <Link href="/manse">무료 만세력</Link>에서 볼 수 있습니다.</p>
      </div>
    );
  }

  const t = dayRead(chart.dGan, today), tm = dayRead(chart.dGan, addDays(today, 1));
  const week = daysFrom(chart.dGan, today, 7);
  const mo = monthRead(chart.dGan, today);
  const tieOf = (ymd: string) => branchTie(chart.dZhi, dayPillar(ymd).zhi, 'day');
  const tie = tieOf(t.ymd), tieTm = tieOf(tm.ymd);
  return (
    <div className="ft-mine" aria-live="polite">
      <h2 className="ft-h">내 오늘</h2>
      {who}
      <div className="ft-card">
        <p className="ft-k">오늘 {t.label} · 일진 {t.ganjiKo} · {t.star}의 날</p>
        <p className="ft-big">{t.head}</p>
        <p>{t.line}</p>
        <p>{t.under}</p>
        {tie && <p className="ft-note">{tie.line}</p>}
        <dl className="ft-areas">
          {(Object.keys(AREA_KO) as (keyof typeof AREA_KO)[]).map(k => <div key={k}><dt>{AREA_KO[k]}</dt><dd>{t.areas[k]}</dd></div>)}
        </dl>
        <p className="ft-ask"><b>스스로 물어볼 것</b>{t.ask}</p>
      </div>
      <div className="ft-card ft-small">
        <p className="ft-k">내일 {tm.label} · 일진 {tm.ganjiKo} · {tm.star}의 날</p>
        <p className="ft-mid">{tm.head}</p>
        <p>{tm.line}</p>
        <p>{tm.under}</p>
        {tieTm && <p className="ft-note">{tieTm.line}</p>}
      </div>
      <div className="ft-card ft-small">
        <p className="ft-k">앞으로 이레</p>
        <ol className="ft-week">
          {week.map((d, i) => { const x = tieOf(d.ymd); return <li key={d.ymd}><span>{i === 0 ? '오늘' : d.label}<small>{d.ganjiKo} · {d.star}</small></span><b>{d.head}{x && x.kind !== 'same' ? <em>{x.kind === 'chung' ? '일지 충' : '일지 합'}</em> : null}</b></li>; })}
        </ol>
      </div>
      {mo && (
        <div className="ft-card ft-small">
          <p className="ft-k">이번 달 · {mo.from}부터 {mo.to}까지 · {mo.ganjiKo}월 · {mo.star}</p>
          <p className="ft-mid">{mo.head}</p>
          <p>{mo.line}</p>
        </div>
      )}
      <p className="ft-cap">일간과 일지로 본 풀이입니다. 여덟 글자 전체는 <Link href="/manse">무료 만세력</Link>에서 볼 수 있습니다.</p>
    </div>
  );
}
