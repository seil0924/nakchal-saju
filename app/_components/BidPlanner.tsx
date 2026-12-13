'use client';
// 입찰 마감일까지 넣을 날(2026-12-09). 대표 카드 '지금 내 흐름' 아래에 붙는다.
// 마감일은 발주처가 정하니, 오늘부터 마감까지 평일을 하루씩 보여 주고 가장 편한 날을 짚는다.
// 공고는 이 기기에만 적어 둔다(localStorage). 이름과 날짜뿐이고 서버로 보내지 않는다.
import { useEffect, useState } from 'react';
import { BID_KEY, BID_MAX, bidError, bidView, readBids, type Bid, type WinDay } from '@/lib/bid-window';
import Link from 'next/link';
import { gaEvent } from '@/lib/ga';
import { bigyoHref, BIGYO_MIN } from '@/lib/bigyo-input';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';

const TONE: Record<WinDay['tone'], string> = { go: '편함', mid: '보통', hold: '미룸' };
const addDays = (ymd: string, k: number) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };

// onCompare: 유료 비교로 넘어가기 직전에 카드의 생년월일을 이 탭에 넘겨 둔다(lib/birth-pass).
export default function BidPlanner({ days, today, place, onCompare }: { days: WinDay[]; today: string; place: string; onCompare?: () => void }) {
  const [bids, setBids] = useState<Bid[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    try { const b = readBids(localStorage.getItem(BID_KEY), today); setBids(b); if (!b.length) setOpen(false); } catch { /* 저장소를 못 읽으면 빈 목록 */ }
  }, [today]);

  function persist(next: Bid[]) {
    setBids(next);
    try { localStorage.setItem(BID_KEY, JSON.stringify(next)); } catch { /* 저장이 막혀도 이번 화면에서는 보여 준다 */ }
  }
  function add() {
    const e = bidError(name.trim(), deadline, today);
    if (e) { setErr(e); return; }
    const b: Bid = { id: Date.now().toString(36), name: name.trim(), deadline };
    persist([...bids, b].sort((x, y) => x.deadline.localeCompare(y.deadline)).slice(0, BID_MAX));
    setName(''); setDeadline(''); setErr(''); setOpen(false);
    gaEvent('bid_add', { place, dday: Math.round((Date.parse(deadline) - Date.parse(today)) / 86400000) });
  }
  function remove(id: string) { persist(bids.filter(b => b.id !== id)); gaEvent('bid_remove', { place }); }

  const full = bids.length >= BID_MAX;
  return (
    <div className="bp">
      <p className="bp-k">입찰 마감일로 보기</p>
      {bids.length === 0 && !open && (
        <button type="button" className="bp-add0" onClick={() => setOpen(true)}>
          <strong>진행 중인 공고 마감일을 넣어 보세요</strong>
          <small>오늘부터 마감까지 평일마다 넣기 편한지 보여 드립니다</small>
        </button>
      )}
      {bids.map(b => {
        const v = bidView(b, days, today);
        return (
          <section key={b.id} className="bp-bid" aria-label={`${b.name || '공고'} 마감 ${b.deadline}`}>
            <header>
              <span><b>{v.dday === 0 ? '오늘 마감' : `D-${v.dday}`}</b>{b.name || '이름 없는 공고'}</span>
              <button type="button" onClick={() => remove(b.id)} aria-label={`${b.name || '공고'} 지우기`}>지우기</button>
            </header>
            <p className="bp-line">{v.line}</p>
            {v.days.length > 0 && (
              <ol className="bp-days">
                {v.days.map(d => {
                  const off = d.weekend || !!d.holiday;
                  const pick = v.best.some(x => x.ymd === d.ymd);
                  return (
                    <li key={d.ymd} className={[off ? 'off' : 't-' + d.tone, pick ? 'pick' : '', d.ymd === b.deadline ? 'end' : ''].join(' ').trim()}
                      title={d.holiday ?? undefined}>
                      <span>{d.short}</span>
                      <em>{off ? (d.holiday ? '휴일' : '주말') : TONE[d.tone]}</em>
                    </li>
                  );
                })}
              </ol>
            )}
            {v.compare.length >= BIGYO_MIN && (
              <Link className="bp-cmp" href={bigyoHref('입찰일', v.compare) + (onCompare ? '&bp=1' : '')} onClick={() => { onCompare?.(); gaEvent('bid_compare', { place }); }}>
                <span>이 {v.compare.length}일을 시간대까지 비교하기</span><small>{won(CAT_INFO.bigyo.price)} · 한 번 결제</small>
              </Link>
            )}
          </section>
        );
      })}
      {open && (
        <div className="bp-form">
          <label><span>공고 이름(선택)</span><input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="예: ○○시 도로 정비공사" /></label>
          <label><span>투찰 마감일</span><input type="date" value={deadline} min={today} max={addDays(today, 120)} onChange={e => setDeadline(e.target.value)} /></label>
          {err && <p className="bp-err" role="alert">{err}</p>}
          <div className="bp-btns">
            <button type="button" className="bp-save" onClick={add}>마감일 넣기</button>
            <button type="button" onClick={() => { setOpen(false); setErr(''); }}>닫기</button>
          </div>
          <p className="bp-note">공고 이름과 마감일은 이 기기에만 저장되고 서버로 보내지 않습니다.</p>
        </div>
      )}
      {bids.length > 0 && !open && !full && <button type="button" className="bp-more" onClick={() => setOpen(true)}>+ 다른 공고 마감일 넣기</button>}
    </div>
  );
}
