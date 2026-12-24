'use client';
import { passBirth, type BirthPass } from '@/lib/birth-pass';
import SavedBirth from '@/app/_components/SavedBirth';
// 자리 사주(宅) — ① 지금 앉은 자리를 보고 ② 옮길 자리를 견준다.
// 문과 책상은 나침반으로, 옮길 자리는 지도로 보여 준다. 좌표는 방위와 거리를 내고 지도에 그리는 데만 쓰고
// 저장하지 않는다(브이월드 이용조건상 응답을 저장할 수 없다).
import { TigerBusy } from '@/app/_components/TigerMotion';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { chartFromInput } from '@/lib/preview';
import { DIR8, judgeMove, yearCaution, moveDays, type MoveVerdict } from '@/lib/taek-map';
import { guaOf, houseHarmony, biboFor, weakElOf, deskAdvice, type Harmony } from '@/lib/taek-house';
import { OH_HANJA, OH_NAME, OH_TEXT } from '@/lib/balju-map';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';

// 지도는 주소 두 곳을 잰 뒤에만 받는다. 문과 책상만 보는 손님에게는 내려보내지 않는다.
const JariLeaflet = dynamic(() => import('./JariLeaflet'), { ssr: false, loading: () => <div className="jr-map">지도를 불러오는 중…</div> });

const VB = 400, C = 200;
const rad = (d: number) => ((d - 90) * Math.PI) / 180;   // 0도 = 북 = 위
const px = (r: number, deg: number): [number, number] => [C + r * Math.cos(rad(deg)), C + r * Math.sin(rad(deg))];

function wedge(i: number, rIn: number, rOut: number) {
  const a0 = i * 45 - 22.5, a1 = i * 45 + 22.5;
  const [x0, y0] = px(rOut, a0), [x1, y1] = px(rOut, a1);
  const [x2, y2] = px(rIn, a1), [x3, y3] = px(rIn, a0);
  return `M${x0} ${y0} A${rOut} ${rOut} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${rIn} ${rIn} 0 0 0 ${x3} ${y3} Z`;
}

type Pt = { lat: number; lng: number; matched: string };
type Me = { el: number; name: string; input: BirthPass };

async function geocode(address: string): Promise<Pt | null> {
  try {
    const r = await fetch('/api/geocode?address=' + encodeURIComponent(address));
    const j = await r.json();
    return j?.ok ? { lat: j.lat, lng: j.lng, matched: j.matched } : null;
  } catch { return null; }
}

export default function JariMap() {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);

  // ① 지금 자리
  const [door, setDoor] = useState<number | null>(null);
  const [desk, setDesk] = useState<number | null>(null);
  const harmony: Harmony | null = useMemo(
    () => (door === null || desk === null ? null : houseHarmony(door, desk)),
    [door, desk],
  );

  // ② 옮길 자리
  const [addrA, setAddrA] = useState('');
  const [addrB, setAddrB] = useState('');
  const [ptA, setPtA] = useState<Pt | null>(null);
  const [ptB, setPtB] = useState<Pt | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function look() {
    if (!addrA.trim() || !addrB.trim()) return;
    setBusy(true); setErr('');
    const [a, b] = await Promise.all([geocode(addrA), geocode(addrB)]);
    setBusy(false);
    if (!a) { setErr('지금 주소를 찾지 못했습니다. 도로명이나 지번으로 다시 넣어 주세요.'); return; }
    if (!b) { setErr('옮길 주소를 찾지 못했습니다. 도로명이나 지번으로 다시 넣어 주세요.'); return; }
    setPtA(a); setPtB(b);
  }

  const year = new Date().getFullYear();
  const caution = useMemo(() => yearCaution(year), [year]);
  const verdict: MoveVerdict | null = useMemo(
    () => (ptA && ptB ? judgeMove(ptA, ptB, me?.el ?? 0, year) : null),
    [ptA, ptB, me, year],
  );
  const days = useMemo(() => moveDays(new Date(), 60).slice(0, 8), []);
  const advice = me ? deskAdvice(me.el) : null;
  const bibo = me ? biboFor(me.el, harmony ?? undefined) : [];

  // 리딩으로 넘길 때 좌표는 빼고 우리가 낸 방위각·거리만 싣는다.
  const payHref = (() => {
    const q = new URLSearchParams({ cat: 'ijeon' });
    if (verdict) { q.set('dg', String(verdict.deg)); q.set('km', String(verdict.km)); }
    if (door !== null) q.set('dr', String(door));
    if (desk !== null) q.set('dk', String(desk));
    // 주소 원문과 생년월일은 공유 링크나 방문 기록에 싣지 않는다.
    if (me) q.set('bp', '1');
    return '/reading?' + q.toString();
  })();

  if (!ready) return <div className="jr-wrap" aria-hidden="true" />;

  return (
    <div className="jr-wrap">
      <SavedBirth skip={!!me} alternative="건너뛰기" onUse={p => {
        const c = chartFromInput(p.birth, p.time || null, p.cal, p.leap, p.city);
        if (c) setMe({ el: weakElOf(c), name: p.name || '대표님', input: p });
      }} />
      {/* ── 나침반 ── */}
      <div className="jr-card">
        <svg viewBox={`0 0 ${VB} ${VB}`} role="img" aria-label="사무실 방위 나침반">
          {DIR8.map((_, i) => (
            <path key={'w' + i} d={wedge(i, 74, 150)}
              fill={i === desk ? 'rgba(199,154,58,.34)' : i === door ? 'rgba(179,56,44,.30)'
                : (i === caution.daejanggun || i === caution.samsal) ? 'rgba(179,56,44,.12)' : '#fff'}
              stroke="var(--krds-color-light-gray-10)" strokeWidth={0.8} />
          ))}
          {DIR8.map((h, i) => {
            const [x, y] = px(168, i * 45);
            const on = i === door || i === desk;
            return (
              <text key={h} x={x} y={y + 4} textAnchor="middle" fontSize={i % 2 ? 11 : 13.5}
                fontWeight={on ? 900 : 600} fill={on ? 'var(--krds-color-light-gray-90)' : 'var(--krds-color-light-gray-60)'}
                style={{ fontFamily: 'var(--serif)' }}>{h}</text>
            );
          })}
          {verdict && (() => {
            const [x, y] = px(146, verdict.deg);
            return (
              <g>
                <line x1={C} y1={C} x2={x} y2={y} stroke="var(--krds-color-light-secondary-60)" strokeWidth={2.4} />
                <circle cx={x} cy={y} r={7} fill="var(--krds-color-light-secondary-60)" />
                <text x={x} y={y + 3.2} textAnchor="middle" fontSize={8} fontWeight={900} fill="#fff"></text>
              </g>
            );
          })()}
          <circle cx={C} cy={C} r={40} fill="#fff" stroke="var(--krds-color-light-gray-10)" />
          <text x={C} y={C - 3} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--krds-color-light-gray-90)">자리</text>
          <text x={C} y={C + 13} textAnchor="middle" fontSize={9} fill="var(--krds-color-light-gray-60)">{verdict ? `${verdict.km}km` : '지금 자리'}</text>
        </svg>
        <div className="jr-cap">
          {verdict
            ? <>옮길 자리는 지금 자리에서 <b>{verdict.dirName}쪽 {verdict.deg}°</b>, <b>{verdict.km}km</b> 떨어져 있습니다</>
            : <>붉은 칸이 <b>출입문</b>, 금빛 칸이 <b>대표 자리</b>입니다</>}
          <span className="jr-caut">
            {year}년에 예부터 조심하라 본 방면: 대장군방 <b>{DIR8[caution.daejanggun]}</b>
            {caution.same ? <>, 삼살방도 같은 <b>{DIR8[caution.samsal]}</b></> : <>, 삼살방 <b>{DIR8[caution.samsal]}</b></>}
          </span>
        </div>
      </div>

      {/* ── ① 지금 자리 ── */}
      <section className="jr-sec">
        <h3 className="jr-h"><em>1</em> 지금 앉은 자리</h3>
        <p className="jr-lead">사무실 문이 어느 쪽에 있고, 대표님 책상이 어느 쪽에 놓였는지만 짚어 주세요.</p>
        <div className="jr-pick">
          <div className="jr-plab">출입문 방위</div>
          <div className="jr-pbtns">
            {DIR8.map((d, i) => (
              <button key={'dr' + i} type="button" className={'jr-pb' + (door === i ? ' on door' : '')}
                aria-pressed={door === i} onClick={() => setDoor(i)}>{d}</button>
            ))}
          </div>
        </div>
        <div className="jr-pick">
          <div className="jr-plab">대표 자리 방위</div>
          <div className="jr-pbtns">
            {DIR8.map((d, i) => (
              <button key={'dk' + i} type="button" className={'jr-pb' + (desk === i ? ' on desk' : '')}
                aria-pressed={desk === i} onClick={() => setDesk(i)}>{d}</button>
            ))}
          </div>
        </div>

        {harmony && (
          <div className={'jr-verd ' + harmony.level}>
            <b>{harmony.title}</b>
            <span>{harmony.body}</span>
            <em>출입문 {harmony.door.dir}쪽 · 대표 자리 {harmony.desk.dir}쪽</em>
          </div>
        )}

        {me && advice && (
          <div className="jr-el">
            {me.name}께 모자란 기운은 <b style={{ color: OH_TEXT[me.el] }}>{OH_HANJA[me.el]}({OH_NAME[me.el]})</b>입니다.
            {' '}자리는 <b>{advice.main.dir}</b>, 어려우면 <b>{advice.alt.dir}</b> 쪽이 낫습니다.
          </div>
        )}

        {me ? (
          <ul className="jr-bibo">
            {bibo.map((b, i) => (
              <li key={i}><b>{b.item}</b><span>{b.where}</span><em>{b.why}</em></li>
            ))}
          </ul>
        ) : (
          <Link className="jr-cta" href="/reading?cat=daepyo">
            생년월일 넣고 모자란 기운 채우기
            <small>기본 성향 무료 · 상세는 선택 구매</small>
          </Link>
        )}
      </section>

      {/* ── ② 옮길 자리 ── */}
      <section className="jr-sec">
        <h3 className="jr-h"><em>2</em> 옮길 자리</h3>
        <p className="jr-lead">지금 사무실과 옮길 곳 주소를 넣으면 방위와 거리를 재 드립니다.</p>
        <label className="jr-fl"><span>지금 사무실</span>
          <input value={addrA} onChange={e => setAddrA(e.target.value)} placeholder="예) 대전 서구 둔산동 1420" />
        </label>
        <label className="jr-fl"><span>옮길 곳</span>
          <input value={addrB} onChange={e => setAddrB(e.target.value)} placeholder="예) 서울 강남구 테헤란로 152" />
        </label>
        <button type="button" className="jr-go" onClick={look} disabled={busy || !addrA.trim() || !addrB.trim()}>
          {busy ? <TigerBusy>방위 재는 중…</TigerBusy> : '방위 보기'}
        </button>
        {err && <div className="jr-err">{err}</div>}

        {verdict && ptA && ptB && (
          <div className={'jr-verd ' + verdict.level}>
            <b>
              {verdict.level === 'caution'
                ? `${verdict.dirName}쪽은 ${year}년에 조심하라 본 방면입니다`
                : verdict.level === 'good'
                  ? `${verdict.dirName}쪽은 대표님께 결이 맞습니다`
                  : `${verdict.dirName}쪽은 특별히 걸리는 것이 없습니다`}
            </b>
            <span>
              {ptA.matched} → {ptB.matched} · {verdict.dirName} {verdict.deg}° · {verdict.km}km
              {verdict.isDaejanggun && ' · 대장군방'}
              {verdict.isSamsal && ' · 삼살방'}
              {verdict.clearYear && ` · 이 방면은 ${verdict.clearYear}년에 풀립니다.`}
            </span>
            <em>대장군방·삼살방은 예부터 조심하라 본 자리일 뿐, 못 간다는 뜻이 아닙니다. 판단은 대표님 몫으로 남깁니다.</em>
          </div>
        )}

        {verdict && ptA && ptB && (
          <figure className="jr-fig">
            <JariLeaflet from={ptA} to={ptB} verdict={verdict} caution={caution} />
            <figcaption>
              지금 사무실을 가운데 두고 여덟 방위를 나눴습니다. 붉은 칸이 {year}년에 조심하라 본 방면이고, 굵은 선이 옮길 곳으로 가는 방향입니다.
            </figcaption>
          </figure>
        )}
      </section>

      {/* ── ③ 이사 택일 ── */}
      <section className="jr-sec">
        <h3 className="jr-h"><em>3</em> 옮기기 좋은 날</h3>
        <p className="jr-lead">앞으로 60일 중 예부터 이사·입주에 쓰던 <b>만·정·성·개</b> 나흘에 드는 날입니다.</p>
        <ul className="jr-days">
          {days.map(d => (
            <li key={d.ymd}>
              <span className="jd">{d.month}/{d.day}<em>{d.dow}</em></span>
              <span className="jk">{d.name}</span>
              <span className="jw"><b>{d.name}</b>{d.why}</span>
              <span className="jg">{d.ganji}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 옮길 주소가 없어도 지금 자리(문·책상) 진단만으로 리포트가 된다. 예전엔 주소 둘을 다 넣어야 버튼이 보여, 이사 계획 없는 손님은 살 수 없었다(2026-10-23). */}
      {(verdict || (door !== null && desk !== null)) ? (
        <Link className="jr-cta pay" href={payHref} onClick={() => { if (me) passBirth(me.input); }}>
          유료 자리 사주 구성 보기
          <small>{verdict ? '지금 자리 진단 · 옮길 자리 판단' : '지금 자리 진단'} · 석 달 치 택일과 시진 · {won(CAT_INFO.ijeon.price)}</small>
        </Link>
      ) : (
        <p className="jr-disc"><b>정식 리포트는</b> 위에서 출입문과 대표 자리 방위를 고르거나, 지금 자리와 옮길 곳 주소를 넣으면 열 수 있습니다.</p>
      )}

      <p className="jr-disc">
        방위는 지구를 둥글게 놓고 두 지점 사이의 각을 재서 냅니다. 날은 절기로 잡은 달과 그날의 간지를 맞춰 가립니다.
        주소와 좌표는 방위를 재고 지도에 그리는 그 순간에만 쓰고 어디에도 저장하지 않습니다.
        지도를 그릴 때 지도 제공자에게는 화면에 보이는 영역만 전달됩니다.
      </p>
    </div>
  );
}
