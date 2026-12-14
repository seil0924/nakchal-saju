'use client';
import ReadingOffer from '@/app/_components/ReadingOffer';
import type { OrderInput } from '@/app/_components/DirectOrder';
import SavedBirth from '@/app/_components/SavedBirth';
// 운세 달력(2026-12-08, 기획서 14번). 달을 넘겨 가며 음력·일진·절기·공휴일·손 없는 날을 본다.
// 이 기기에 저장한 생년월일이 있으면 고른 날이 내 일간에게 어떤 날인지도 같이 보여 준다. 계산은 전부 브라우저에서 한다.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { calMonth, inRange, shiftMonth, lunarText, type CalDay } from '@/lib/calendar';
import { dayRead, branchTie, dayPillar } from '@/lib/fortune';
import { chartFromInput } from '@/lib/preview';
import { ILGAN } from '@/lib/ilgan';
import { kstYmd } from '@/lib/kst';
import { gaEvent } from '@/lib/ga';
import { josa } from '@/lib/josa';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export default function CalendarView({ today: serverToday }: { today: string }) {
  const [today, setToday] = useState(serverToday);
  const [ym, setYm] = useState({ y: +serverToday.slice(0, 4), m: +serverToday.slice(5, 7) });
  const [pick, setPick] = useState(serverToday);
  const [me, setMe] = useState<{ gan: number; zhi: number; input: OrderInput } | null>(null);

  useEffect(() => {
    const t = kstYmd(); setToday(t);
    if (t !== serverToday) { setYm({ y: +t.slice(0, 4), m: +t.slice(5, 7) }); setPick(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mon = useMemo(() => calMonth(ym.y, ym.m), [ym]);
  const prev = shiftMonth(ym.y, ym.m, -1), next = shiftMonth(ym.y, ym.m, 1);
  // 달을 넘기면 그 달의 하루를 골라 둔다. 안 그러면 고른 날 칸이 사라진다. 이번 달이면 오늘, 아니면 1일.
  const go = (t: { y: number; m: number }) => { if (!inRange(t.y, t.m)) return; setYm(t);
    const mm = String(t.m).padStart(2, '0'); setPick(today.startsWith(`${t.y}-${mm}-`) ? today : `${t.y}-${mm}-01`); gaEvent('calendar_month', { ym: `${t.y}-${String(t.m).padStart(2, '0')}` }); };
  const sel: CalDay | undefined = mon.days.find(d => d.ymd === pick);
  const mine = sel && me ? dayRead(me.gan, sel.ymd) : null;
  const tie = sel && me ? branchTie(me.zhi, dayPillar(sel.ymd).zhi, 'day') : null;
  const sons = mon.days.filter(d => d.son), terms = mon.days.filter(d => d.term), hols = mon.days.filter(d => d.holiday);
  const dayName = (d: CalDay) => `${ym.m}월 ${d.d}일(${d.dowKo})`;

  return (
    <div className="cal">
      <div className="cal-l">
      <div className="cal-nav">
        <button type="button" onClick={() => go(prev)} disabled={!inRange(prev.y, prev.m)} aria-label="이전 달">이전 달</button>
        <h2 aria-live="polite">{ym.y}년 {ym.m}월</h2>
        <button type="button" onClick={() => go(next)} disabled={!inRange(next.y, next.m)} aria-label="다음 달">다음 달</button>
      </div>

      <div className="cal-grid" role="grid" aria-label={`${ym.y}년 ${ym.m}월 달력`}>
        {DOW.map((w, i) => <div key={w} className={'cal-dow' + (i === 0 ? ' is-sun' : '')} role="columnheader">{w}</div>)}
        {Array.from({ length: mon.lead }, (_, i) => <div key={'e' + i} className="cal-empty" />)}
        {mon.days.map(d => (
          <button type="button" key={d.ymd} role="gridcell" aria-selected={d.ymd === pick}
            className={'cal-day' + (d.ymd === pick ? ' on' : '') + (d.ymd === today ? ' today' : '') + (d.dow === 0 || d.holiday ? ' red' : '')}
            aria-label={`${dayName(d)} ${lunarText(d.lunar)} ${d.ganjiKo}일${d.term ? ' ' + d.term : ''}${d.holiday ? ' ' + d.holiday : ''}${d.son ? ' 손 없는 날' : ''}`}
            onClick={() => setPick(d.ymd)}>
            <b>{d.d}</b>
            <span>{d.lunar.d === 1 || d.d === 1 ? `${d.lunar.leap ? '윤' : ''}${d.lunar.m}.${d.lunar.d}` : d.lunar.d}</span>
            {/* 절기와 손 없는 날이 겹치는 날(2026-12-07 대설)은 둘 다 적는다 */}
            {d.term && <em>{d.term}</em>}
            {(d.son || !d.term) && <em>{d.son ? '손' : ''}</em>}
          </button>
        ))}
      </div>
      <p className="cal-legend">작은 숫자는 음력 날짜입니다. <b>손</b>은 손 없는 날, 두 글자는 그날 드는 절기입니다. 붉은 날짜는 일요일과 공휴일입니다.</p>
      </div>
      <div className="cal-r">

      {sel && (
        <div className="cal-card" aria-live="polite">
          <p className="cal-k">{ym.y}년 {dayName(sel)}{sel.ymd === today ? ' · 오늘' : ''}</p>
          <dl className="cal-kv">
            <dt>음력</dt><dd>{lunarText(sel.lunar)}</dd>
            <dt>일진</dt><dd>{sel.ganjiKo} {sel.ganji}</dd>
            {sel.term && <><dt>절기</dt><dd>{sel.term}{josa(sel.term, '이')} 드는 날</dd></>}
            {sel.holiday && <><dt>공휴일</dt><dd>{sel.holiday}</dd></>}
            <dt>손 없는 날</dt><dd>{sel.son ? '손 없는 날입니다' : '해당하지 않습니다'}</dd>
          </dl>
          {!me && <SavedBirth action="내 일간으로 보기" alternative="건너뛰기" onUse={p => {
            const c = chartFromInput(p.birth, p.time || null, p.cal, p.leap, p.city);
            if (c) setMe({ gan: c.dGan, zhi: c.dZhi, input:{...p,time:p.time||undefined} });
          }}>
            <p className="cal-cap"><Link href="/manse">무료 만세력</Link>에서 내 생일을 저장하면 날짜별로 내 일간의 흐름도 볼 수 있어요.</p>
          </SavedBirth>}
          {mine && me
            ? <div className="cal-mine"><p className="cal-k">내 일간 {ILGAN[me.gan].ko}{ILGAN[me.gan].el} 기준 · {mine.star}의 날</p><p className="cal-big">{mine.head}</p><p>{mine.line}</p>{tie && <p className="cal-note">{tie.line}</p>}</div>
            : null}
        </div>
      )}

      <div className="cal-lists">
        <section aria-labelledby="cal-son-h">
          <h3 id="cal-son-h">{ym.m}월 손 없는 날</h3>
          <ul>{sons.map(d => <li key={d.ymd}><button type="button" onClick={() => setPick(d.ymd)}>{dayName(d)}<small>{lunarText(d.lunar)}{d.holiday ? ` · ${d.holiday}` : ''}</small></button></li>)}</ul>
        </section>
        <section aria-labelledby="cal-term-h">
          <h3 id="cal-term-h">{ym.m}월 절기와 공휴일</h3>
          <ul>
            {terms.map(d => <li key={'t' + d.ymd}><button type="button" onClick={() => setPick(d.ymd)}>{d.term}<small>{dayName(d)}</small></button></li>)}
            {hols.map(d => <li key={'h' + d.ymd}><button type="button" onClick={() => setPick(d.ymd)}>{d.holiday}<small>{dayName(d)}</small></button></li>)}
          </ul>
        </section>
      </div>
        <ReadingOffer kind="dates" input={me?.input} />
      </div>
    </div>
  );
}
