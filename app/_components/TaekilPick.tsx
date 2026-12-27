'use client';
// 한국어 택일 화면. 무엇을 하려는지 고르면 앞으로 석 달 중 맞는 날을 내놓는다.
// 피하는 날도 접어서 같이 둔다 — 겁주려는 게 아니라 왜 그날은 빼는지 보이려는 것이다.
// 계산은 lib/daypicker-en 하나만 쓴다(lib/taekil 이 그걸 감싸고 있다).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { TAEKIL, OFFICER_KO, goodDays, badDays, taekilBySlug } from '@/lib/taekil';
import { kstYmd, dateFromYmd } from '@/lib/kst';
import BigyoBar, { toggleCand } from '@/app/_components/BigyoBar';
import { isPurpose } from '@/lib/bigyo-input';
import { takeDateShortlist } from '@/lib/bigyo-shortlist';

const TONE = ['a', 'b', 'c', 'd'];
// 요일은 영어판 엔진이 Fri·Sun 으로 내준다. 계산을 갈라 놓지 않으려고 그대로 두고,
// 화면에 쓸 때만 한글로 바꾼다.
const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];
const dowKo = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return DOW_KO[new Date(y, m - 1, d).getDay()];
};
const monthLabel = (key: string) => `${key.slice(0, 4)}년 ${Number(key.slice(5))}월`;

// todayYmd — 서버가 그린 날(한국 기준). 이걸로 첫 그림을 서버와 똑같이 그려야 하이드레이션이 맞는다.
// 렌더 중에 new Date() 를 부르면 서버(UTC·빌드 시점)와 브라우저의 "오늘" 이 달라 React 오류 #425 가 났다.
// 브라우저가 붙은 뒤 날짜가 넘어갔으면 그때 한 번 다시 그린다.
export default function TaekilPick({ slug, showTabs = false, todayYmd }: { slug: string; showTabs?: boolean; todayYmd: string }) {
  const [cur, setCur] = useState(slug);
  const [todayKey, setTodayKey] = useState(todayYmd);
  useEffect(() => { const k = kstYmd(); if (k !== todayKey) setTodayKey(k); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const today = useMemo(() => dateFromYmd(todayKey), [todayKey]);
  const good = useMemo(() => goodDays(cur, today, 90), [cur, today]);
  const bad = useMemo(() => badDays(today, 90), [today]);
  const [openAvoid, setOpenAvoid] = useState(false);
  const [sel, setSel] = useState<string[]>([]);   // 비교할 후보 날짜
  useEffect(() => {
    if (window.location.hash !== '#bigyo') return;
    const dates = takeDateShortlist(slug);
    if (dates.length) setSel(dates);
  }, [slug]);
  const [month, setMonth] = useState('');
  const months = [...new Set([...good, ...bad].map(day => day.ymd.slice(0, 7)))].sort();
  const [offset,setOffset]=useState(0);
  useEffect(()=>setOffset(0),[month,cur,todayKey]);
  const activeMonth = months.includes(month) ? month : '';
  const shownGood = activeMonth ? good.filter(day => day.ymd.startsWith(activeMonth)) : good;
  const shownBad = activeMonth ? bad.filter(day => day.ymd.startsWith(activeMonth)) : bad;
  const start=offset>=shownGood.length?0:offset;
  const t = taekilBySlug(cur);
  if (!t) return null;

  return (
    <section className="dp dp-ko" id="date-picker" aria-label="택일 후보 고르기" tabIndex={-1}>
      {showTabs && (
        <div className="dp-pick">
          <span className="dp-lab" id="date-picker-purpose">무엇을 하려는 날인가</span>
          <div className="dp-btns" role="group" aria-labelledby="date-picker-purpose">
            {TAEKIL.map(x => (
              <button key={x.slug} type="button" className={'dp-b' + (cur === x.slug ? ' on' : '')}
                aria-pressed={cur === x.slug} onClick={() => setCur(x.slug)}>{x.kw.replace(' 택일', '')}</button>
            ))}
          </div>
        </div>
      )}

      <p className="dp-blurb">{t.pick} 오늘부터 90일을 봅니다.</p>

      <div className="dp-key">
        {t.good.map((o, i) => (
          <span key={o} className={'dp-chip ' + TONE[i]}>
            <b>{OFFICER_KO[o].hanja}</b> {OFFICER_KO[o].name}
          </span>
        ))}
      </div>

      <p className="bg-note">이 표는 모든 업체가 같이 보는 날입니다. 대표님 일간과 일지까지 따지면 남는 날이 달라집니다. 날을 두세 개 고르시면 대표님 사주로 순위를 매겨 드립니다.</p>
      <div className="dp-month-filter">
        <label>보고 싶은 달
          <select value={activeMonth} onChange={event => setMonth(event.target.value)}>
            <option value="">앞으로 90일 전체</option>
            {months.map(key => <option key={key} value={key}>{monthLabel(key)}</option>)}
          </select>
        </label>
        {isPurpose(cur) && <a href="#bigyo">날짜 직접 넣기</a>}
      </div>
      <p className="dp-result-count" role="status">
        {activeMonth ? monthLabel(activeMonth) : '앞으로 90일'}에 볼 수 있는 후보 {shownGood.length}일{sel.length ? ` · ${sel.length}개 선택` : ''}
      </p>
      {shownGood.length === 0 && <p className="dp-blurb">이 기간에는 해당하는 날이 없습니다. 다른 달을 골라 보세요.</p>}
      <ul className="dp-days pick">
        {shownGood.slice(start,start+5).map(d => (
          <li key={d.ymd} className={(TONE[d.rank] || 'd') + (sel.includes(d.ymd) ? ' sel' : '')}>
            <time className="dd" dateTime={d.ymd}>{d.month}/{d.day}<em>{dowKo(d.ymd)}</em></time>
            <span className="dh">{OFFICER_KO[d.officer].hanja}</span>
            <span className="dw"><b>{OFFICER_KO[d.officer].name}</b>{OFFICER_KO[d.officer].gist}</span>
            <span className="dg">{d.ganji}
              <button type="button" className="dp-pickb" aria-pressed={sel.includes(d.ymd)}
                aria-label={`${d.month}월 ${d.day}일 ${sel.includes(d.ymd) ? '빼기' : '비교할 날로 고르기'}`}
                disabled={!sel.includes(d.ymd) && sel.length >= 3} onClick={() => setSel(toggleCand(sel, d.ymd))}>
                {sel.includes(d.ymd) ? '골랐음' : '고르기'}
              </button>
            </span>
          </li>
        ))}
      </ul>

      {shownGood.length>5 && <nav className="short-pages" aria-label="후보 날짜 넘기기">
        <button type="button" disabled={!start} onClick={()=>setOffset(start-5)}>‹ 이전</button>
        <span aria-live="polite">{start/5+1} / {Math.ceil(shownGood.length/5)}</span>
        <button type="button" disabled={start+5>=shownGood.length} onClick={()=>setOffset(start+5)}>다음 ›</button>
      </nav>}
      {isPurpose(cur) && <BigyoBar purpose={cur} sel={sel} setSel={setSel} />}

      <button type="button" className="dp-toggle" onClick={() => setOpenAvoid(v => !v)} aria-expanded={openAvoid} aria-controls="date-picker-avoid">
        피하는 날 {shownBad.length}일 {openAvoid ? '접기' : '펼쳐 보기'}
      </button>

      <div id="date-picker-avoid" hidden={!openAvoid}>
        {openAvoid && (
        <ul className="dp-days avoid">
          {shownBad.map(d => (
            <li key={d.ymd}>
              <time className="dd" dateTime={d.ymd}>{d.month}/{d.day}<em>{dowKo(d.ymd)}</em></time>
              <span className="dh">{OFFICER_KO[d.officer].hanja}</span>
              <span className="dw"><b>{OFFICER_KO[d.officer].name}</b>{OFFICER_KO[d.officer].gist}</span>
              <span className="dg">{d.ganji}</span>
            </li>
          ))}
        </ul>
        )}
      </div>

      <Link className="dp-cta" href={t.cta.href}>{t.cta.label}<em>{t.cta.note}</em></Link>

      <p className="dp-disc">
        달은 그날이 든 <b>절기</b> 구간으로 가르고, 그 구간에 일지를 견주어 건제십이신을 냅니다.
        절기 시각은 표에서 읽지 않고 태양 황경으로 직접 계산합니다. 책력의 셈법이지 예언이 아닙니다.
        계약 조건과 비용과 사람이 먼저이고, 이건 그 위에 얹는 참고입니다.
      </p>
    </section>
  );
}

