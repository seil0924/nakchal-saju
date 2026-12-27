'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CLIENTS, clientSlug } from '@/lib/clients';
import { PRICE_BALJU_PASS, PRICE_FULL, won } from '@/lib/constants';
import ScrollReveal from '@/app/_components/ScrollReveal';
import PersonPicker from '@/app/_components/PersonPicker';
import BaljuMap from '@/app/_components/BaljuMap';
import { type Person } from '@/lib/people';
import { passBirth } from '@/lib/birth-pass';
import SiteTop from '@/app/_components/SiteTop';
import Mascot from '@/app/_components/Mascot';

export default function Balju() {
  const [q, setQ] = useState('');
  const [page,setPage] = useState(0);
  const top = useRef<HTMLHeadingElement>(null);
  const size = 6;
  function move(to:number) {
    setPage(to);
    top.current?.focus({preventScroll:true});
    top.current?.scrollIntoView({block:'start'});
  }
  const router = useRouter();
  const [pick, setPick] = useState<{ name: string; date: string } | null>(null); // 선택된 발주처
  // 발주처 고른 뒤 '본인(대표)' 선택 → 리딩으로 (양쪽 프리필)
  function onSelf(self: Person) {
    if (!pick) return;
    // 발주처 이름과 설립일은 공개 정보라 주소에 둔다. 대표 생년월일·성함·시각은 싣지 않는다(lib/birth-pass).
    const cal = self.cal === 'lunar' ? 'lunar' : 'solar';
    const passed = passBirth({ birth: self.date, cal, leap: cal === 'lunar' && !!self.leap, name: self.name || '', ...(self.time && self.timeMode !== 'N' ? { time: self.time } : {}), ...(self.gender ? { gender: self.gender } : {}) });
    const qs = new URLSearchParams({ cat: 'balju', ck: 'client', cn: pick.name, cd: pick.date, ...(passed ? { bp: '1' } : {}) });
    router.push(`/reading?${qs.toString()}`);
  }
  // 발주처 즐겨찾기 (localStorage) — 자주 보는 기관을 저장해 재방문 때 바로
  const [fav, setFav] = useState<string[]>([]);
  useEffect(() => { try { const s = localStorage.getItem('nakchal_fav_balju'); if (s) setFav(JSON.parse(s)); } catch { /* noop */ } }, []);
  const toggleFav = (name: string, e: React.MouseEvent) => { e.stopPropagation(); e.preventDefault(); setFav(prev => { const next = prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]; try { localStorage.setItem('nakchal_fav_balju', JSON.stringify(next)); } catch { /* noop */ } return next; }); };
  const favClients = CLIENTS.filter(c => fav.includes(c.name));

  // 핵심(封) 발주처를 상단으로 정렬 + 검색 필터
  const list = CLIENTS.filter(c => c.name.includes(q.trim()) || c.cat.includes(q.trim())).slice().sort((a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0));

  const itemListLd = { '@context': 'https://schema.org', '@type': 'ItemList', name: '공공 발주처 궁합 목록', numberOfItems: CLIENTS.length,
    itemListElement: CLIENTS.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `https://nakchalsaju.com/balju/${clientSlug(c.name)}` })) };
  return (
    <div className="app home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <ScrollReveal />
      <SiteTop />
      <Mascot art="client" className="pageart" eager />

      <div className="hero">
        <h1 style={{ fontSize: 'var(--krds-pc-font-size-body-medium)', marginTop: 8, lineHeight: 1.35 }}>어느 발주처와<br />궁합을 볼까요?</h1>
        <div style={{ color: 'var(--krds-color-light-gray-60)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', marginTop: 8, fontWeight: 'var(--krds-font-weight-regular)' }}>기본 궁합 무료 · 상세 한 곳 {won(PRICE_FULL)} · 전체 패스 {won(PRICE_BALJU_PASS)}</div>
      </div>

      <details className="bal-links">
        <summary>내 사주와 맞는 발주처 지도 보기</summary>
        <BaljuMap />
      </details>

      <div className="searchbar">
        <span className="si"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg></span>
        <input value={q} onChange={e => {setPage(0);setQ(e.target.value);}} placeholder="발주처 이름·분야로 검색" aria-label="발주처 검색" type="search" />
      </div>

      {favClients.length > 0 && !q && (
        <div className="favbal">
          <div className="favbal-h">★ 즐겨찾는 발주처</div>
          <div className="favbal-chips">
            {favClients.map(c => (
              <button key={c.name} className="favbal-chip" onClick={() => setPick({ name: c.name, date: c.date })}>{c.name}</button>
            ))}
          </div>
        </div>
      )}
      <div className="balist">
        <h2 className="bal-head" ref={top} tabIndex={-1} aria-live="polite">{q?'검색 결과':'발주처'} {list.length}곳{list.length>size && ' · '+(page+1)+' / '+Math.ceil(list.length/size)+'쪽'}</h2>
        {list.length === 0 && <div className="balnote">‘{q}’에 맞는 발주처가 아직 없습니다. 더 많은 발주처를 계속 추가하고 있어요.</div>}
        {list.slice(page*size,(page+1)*size).map(c => (
          <div key={c.name} className="li">
            <button type="button" className={'favstar' + (fav.includes(c.name) ? ' on' : '')} aria-pressed={fav.includes(c.name)} aria-label={c.name+' 즐겨찾기'} onClick={(e) => toggleFav(c.name, e)}>{fav.includes(c.name) ? '★' : '☆'}</button>
            <button className="bal-pick" type="button" onClick={() => setPick({ name: c.name, date: c.date })}>
            <div className="t"><b>{c.name} {c.core && <span className="corelock">핵심</span>}</b><span>{c.date.slice(0, 4)} 설립 · {c.cat}</span></div>
            <div className="r">기본 무료 ›</div>
            </button>
          </div>
        ))}
        {list.length>size && <nav aria-label="발주처 목록" className="bal-pager">
          <button type="button" disabled={!page} onClick={()=>move(page-1)}>‹ 이전</button>
          <span>{page+1} / {Math.ceil(list.length/size)}쪽</span>
          <button type="button" disabled={(page+1)*size>=list.length} onClick={()=>move(page+1)}>다음 ›</button>
        </nav>}
      </div>
      <div className="balnote"><b>핵심</b> 표시와 관계없이 궁합 점수와 거래 전에 먼저 볼 조건은 무료입니다. 가상 사례와 금액 계산, 서류와 질문 예시는 상세 풀이에서 볼 수 있어요.<br />설립일은 공개 연혁을 바탕으로 정리했습니다.</div>

      <details className="bal-links">
        <summary>발주처별 상세 분석 전체 목록</summary>
        <nav aria-label="발주처별 상세 분석">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {CLIENTS.map(c => (<Link key={c.name} href={`/balju/${clientSlug(c.name)}`} style={{ fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', color: 'var(--krds-color-light-gray-60)', background: 'var(--krds-color-light-gray-5)', border: '1px solid var(--krds-color-light-gray-10)', borderRadius: 'var(--krds-radius-max)', padding: '5px 10px', textDecoration: 'none' }}>{c.name}</Link>))}
        </div>
        </nav>
      </details>

      <PersonPicker open={!!pick} kind="self" title="궁합 볼 대표를 고르세요" onPick={onSelf} onClose={() => setPick(null)} />
    </div>
  );
}
