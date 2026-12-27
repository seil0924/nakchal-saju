'use client';
import FortunePicker from '@/app/fortune/FortunePicker';
import ReadingOffer from '@/app/_components/ReadingOffer';
import { basicReading } from '@/lib/free-reading';
import { birthPlace } from '@/lib/korea-city';
import BirthCity from '@/app/_components/BirthCity';
import SavedBirth from '@/app/_components/SavedBirth';
// 무료 만세력(2026-12-08, 기획서 5·6번). 이 화면에서만 계산한다.
// 생년월일은 서버로 보내지 않고, 주소에도 싣지 않는다. 저장은 손님이 고를 때만 이 기기에 한다.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { EL_HEX, type Birthplace } from '@/lib/manse-core';
import { manseView, manseError, EL_KO, EL_HANJA, GROUP_KO, GROUP_HINT, type ManseView, type Cell } from '@/lib/manse-view';
import { searchCities, cityKey, type City } from '@/lib/cities';
import { savePerson, removePerson } from '@/lib/people';
import { gaEvent } from '@/lib/ga';
import { currentBlock, spanText } from '@/lib/daeun';
import { kstYmd } from '@/lib/kst';
import { ANIMALS } from '@/lib/zodiac';
import { ZHI_KO } from '@/lib/siksin';
import { josa } from '@/lib/josa';
import type { Calendar } from '@/lib/reading-input';
import './manse.css';

type Form = { city?: string; birth: string; cal: Calendar; leap: boolean; knowTime: boolean; time: string; abroad: boolean; gender: '' | 'M' | 'F' };
const EMPTY: Form = { birth: '', cal: 'solar', leap: false, knowTime: false, time: '', abroad: false, gender: '' };
const THIS_YEAR = Number(kstYmd().slice(0, 4));

function Glyph({ c, label }: { c: Cell | null; label: string }) {
  if (!c) return <div className="ms-cell ms-empty" aria-label={`${label} 없음`}><b>?</b><span>시각 모름</span></div>;
  return (
    <div className="ms-cell">
      <b data-ink={c.el} aria-label={`${c.ko} ${c.hanja}`}>{c.hanja}</b>
      <span>{c.ko} · {c.yang ? '양' : '음'} {EL_KO[c.el]}</span>
    </div>
  );
}

export default function ManseCalc() {
  const [f, setF] = useState<Form>(EMPTY);
  const [place, setPlace] = useState<City | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [res, setRes] = useState<{ v: ManseView; f: Form; place: City | null } | null>(null);
  const [err, setErr] = useState('');
  const [savedId, setSavedId] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const cityInput = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const hits = useMemo(() => searchCities(q), [q]);



  useEffect(() => {
    if (!res) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  }, [res]);

  const touch = () => { if (!started.current) { started.current = true; gaEvent('service_start', { service: 'manse' }); } };
  const set = (p: Partial<Form>) => { touch(); setRes(null); setErr(''); setF(s => ({ ...s, ...p })); };

  function run() {
    touch();
    if (f.knowTime && !f.time) { setErr('태어난 시각을 골라 주세요. 모르면 모릅니다를 누르세요.'); return; }
    if (f.abroad && !place) { setErr('태어난 도시를 골라 주세요.'); return; }
    const where: Birthplace = f.abroad && place ? { lng: place.lng, tz: place.tz } : birthPlace(f.knowTime ? f.city : undefined);
    const input = { birth: f.birth, time: f.knowTime ? f.time : null, cal: f.cal, leap: f.cal === 'lunar' && f.leap, place: where, gender: f.gender || null };
    const bad = manseError(input);
    if (bad) { setErr(bad); return; }
    const v = manseView(input);
    if (!v) { setErr('계산하지 못했습니다. 날짜를 다시 골라 주세요.'); return; }
    setRes({ v, f, place: f.abroad ? place : null }); setSavedId('');
    // 생년월일 같은 값은 보내지 않는다. 어떤 종류의 입력이었는지만 남긴다.
    gaEvent('service_complete', { service: 'manse', calendar: f.cal, time_known: f.knowTime, abroad: f.abroad, daeun: !!f.gender });
  }

  function save() {
    if (!res) return;
    try {
      const rec = savePerson({ kind: 'self', date: res.f.birth, city: res.f.city, cal: res.f.cal, leap: res.f.cal === 'lunar' && res.f.leap, time: res.f.knowTime ? res.f.time : null, timeMode: res.f.knowTime ? 'Y' : 'N', ...(res.f.gender ? { gender: res.f.gender } : {}) });
      setSavedId(rec.id);
    } catch { setErr('이 브라우저에서는 저장할 수 없습니다.'); }
  }
  function unsave() { try { removePerson(savedId); } catch { /* 없음 */ } setSavedId(''); }

  const edit = () => {
    setRes(null);
    requestAnimationFrame(()=>form.current?.querySelector('select')?.focus());
  };
  const form = useRef<HTMLDivElement>(null);
  const v = res?.v;
  const rf = res?.f;
  const reading = v && basicReading(v);
  const dateText = (o: { y: number; m: number; d: number }) => `${o.y}년 ${o.m}월 ${o.d}일`;
  const shiftText = (n: number) => (n === 0 ? '고치지 않음' : `${Math.abs(n) >= 60 ? `${Math.floor(Math.abs(n) / 60)}시간 ` : ''}${Math.abs(n) % 60 ? `${Math.abs(n) % 60}분 ` : ''}${n < 0 ? '뺌' : '더함'}`);

  return (
    <div className="ms">
      <div className="ms-form" ref={form}>
        <SavedBirth skip={!!f.birth || f.abroad} onUse={p => set({ birth: p.birth, cal: p.cal, leap: p.leap, knowTime: !!p.time, time: p.time || '', city: p.city, gender: p.gender || '' })} />
        <fieldset className="ms-f">
          <legend>달력</legend>
          <div className="ms-seg" role="group" aria-label="달력">
            <button type="button" className={f.cal === 'solar' ? 'on' : undefined} aria-pressed={f.cal === 'solar'} onClick={() => set({ cal: 'solar', leap: false })}>양력</button>
            <button type="button" className={f.cal === 'lunar' && !f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && !f.leap} onClick={() => set({ cal: 'lunar', leap: false })}>음력</button>
            <button type="button" className={f.cal === 'lunar' && f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && f.leap} onClick={() => set({ cal: 'lunar', leap: true })}>음력 윤달</button>
          </div>
        </fieldset>
        <fieldset className="ms-f">
          <legend>생년월일</legend>
          <DateSelect value={f.birth} onChange={b => set({ birth: b })} cal={f.cal} leap={f.leap} yearFrom={1920} yearTo={THIS_YEAR} />
        </fieldset>
        <fieldset className="ms-f">
          <legend>태어난 시각</legend>
          <div className="ms-seg two" role="group" aria-label="태어난 시각">
            <button type="button" className={!f.knowTime ? 'on' : undefined} aria-pressed={!f.knowTime} onClick={() => set({ knowTime: false })}>모릅니다</button>
            <button type="button" className={f.knowTime ? 'on' : undefined} aria-pressed={f.knowTime} onClick={() => set({ knowTime: true })}>압니다</button>
          </div>
          {f.knowTime
            ? <input className="ms-in" type="time" aria-label="태어난 시각" value={f.time} onChange={e => set({ time: e.target.value })} />
            : <p className="ms-help">시각을 모르면 시주를 비워 두고 세 기둥만 냅니다.</p>}
        </fieldset>
        <fieldset className="ms-f">
          <legend>태어난 곳</legend>
          <div className="ms-seg two" role="group" aria-label="태어난 곳">
            <button type="button" className={!f.abroad ? 'on' : undefined} aria-pressed={!f.abroad} onClick={() => set({ abroad: false })}>한국</button>
            <button type="button" className={f.abroad ? 'on' : undefined} aria-pressed={f.abroad} onClick={() => set({ abroad: true })}>해외</button>
          </div>
          {!f.abroad && f.knowTime && <BirthCity city={f.city} onChange={city => set({ city })} />}
          {f.abroad && (
            <div className="ms-place" onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }} onKeyDown={(event) => {
              if (event.key !== 'Escape' || !open) return;
              cityInput.current?.focus();
              setOpen(false);
            }}>
              <input ref={cityInput} className="ms-in" aria-label="태어난 도시" aria-describedby="ms-place-hint" value={open ? q : (place ? cityKey(place) : '')} placeholder="도시 이름을 영어로 찾습니다. 예) Tokyo"
                onFocus={() => { setOpen(true); setQ(''); }} onChange={e => { setOpen(true); setQ(e.target.value); }} />
              {open && hits.length > 0 && (
                <ul className="ms-hits" aria-label="도시 검색 결과">
                  {hits.map(c => <li key={cityKey(c)}><button type="button" onClick={() => {
                    touch();
                    setErr('');
                    setPlace(c);
                    cityInput.current?.focus();
                    setOpen(false);
                  }}>{c.city}<em>{c.country}</em></button></li>)}
                </ul>
              )}
              {open && q.trim() && hits.length === 0 && <p className="ms-help" role="status">맞는 도시가 없습니다.</p>}
              <p id="ms-place-hint" className="ms-help">목록에 없으면 가장 가까운 큰 도시를 고르세요. 경도 1도 차이는 4분입니다.</p>
            </div>
          )}
        </fieldset>
        <fieldset className="ms-f">
          <legend>성별 (대운을 볼 때만)</legend>
          <div className="ms-seg" role="group" aria-label="성별">
            <button type="button" className={f.gender === '' ? 'on' : undefined} aria-pressed={f.gender === ''} onClick={() => set({ gender: '' })}>고르지 않음</button>
            <button type="button" className={f.gender === 'M' ? 'on' : undefined} aria-pressed={f.gender === 'M'} onClick={() => set({ gender: 'M' })}>남</button>
            <button type="button" className={f.gender === 'F' ? 'on' : undefined} aria-pressed={f.gender === 'F'} onClick={() => set({ gender: 'F' })}>여</button>
          </div>
          <p className="ms-help">대운은 성별에 따라 흐르는 방향이 달라 성별을 골라야 나옵니다.</p>
        </fieldset>
        <button type="button" className="ms-go" onClick={run}>만세력 보기</button>
        {err && <p className="ms-err" role="alert">{err}</p>}
        <p className="ms-assure">무료 풀이는 이 기기에서 계산합니다. 유료 주문 시에만 입력 정보를 전송합니다.</p>
      </div>

      {v && rf && (
        <div className="ms-out">
          <h2 className="ms-result-heading" ref={heading} tabIndex={-1}>만세력 결과</h2>
          <p className="ms-sum">
            {rf.cal === 'lunar' ? (rf.leap ? '음력 윤달 ' : '음력 ') : '양력 '}{dateText({ y: +rf.birth.slice(0, 4), m: +rf.birth.slice(5, 7), d: +rf.birth.slice(8, 10) })}
            {rf.knowTime ? ` ${rf.time}` : ' · 시각 모름'} · {res.place ? cityKey(res.place) : (rf.knowTime && rf.city) || '한국'}
          </p>

          {reading && (
            <section className="reading-text" aria-labelledby="ms-h-dm">
              <p className="rt-key">무료 기본 풀이 · {v.dayMaster.slug} 일간</p>
              <h2 id="ms-h-dm">{reading.title}</h2>
              <p>{reading.nature}</p>
              <FortunePicker columns={3} label="내 무료 풀이" choices={[
                {id:'ms-business',label:'사업운'}, {id:'ms-money',label:'금전운'}, {id:'ms-contract',label:'계약운'},
              ]}>
                <p>{reading.business}</p>
                <p>{reading.money}</p>
                <p>{reading.contract}</p>
              </FortunePicker>
              <p className="rt-reason"><b>내 사주에서 이렇게 읽은 이유</b>
                나를 나타내는 일간은 {v.dayMaster.slug}입니다. {v.dayMaster.image}에 비유해요. 태어난 달의 중심 기운은 {v.interp.monthStar}입니다.
                일간을 뺀 {v.hourKnown ? '일곱' : '다섯'} 자리 중 {v.groups[reading.group]}곳에 {GROUP_KO[reading.group]} 기운이 보여요.
                {v.interp.leaders.length>1 && ' 비중이 같은 기운 중 하나를 중심으로 읽었어요.'}
                {v.alt && ' 절기가 바뀌는 날이라 출생 시각에 따라 풀이가 달라질 수 있어요.'}</p>
            </section>
          )}

          <details className="ms-fold">
            <summary>무료 사주표와 오행·십성 분포</summary>
          <section className="ms-card ms-pillars" aria-labelledby="ms-h-pillars">
            <h2 id="ms-h-pillars" style={{scrollMarginTop:96}}>무료 사주표 · {v.hourKnown ? "여덟 글자" : "시주를 뺀 여섯 글자"}</h2>
            <div className="ms-grid">
              {v.pillars.map(p => (
                <div className={'ms-col' + (p.key === 'day' ? ' day' : '')} key={p.key}>
                  <div className="ms-pos">{p.label}</div>
                  <div className="ms-star">{p.stem ? p.stem.star : ' '}</div>
                  <Glyph c={p.stem} label={`${p.label} 천간`} />
                  <Glyph c={p.branch} label={`${p.label} 지지`} />
                  <div className="ms-star">{p.branch ? p.branch.star : ' '}</div>
                  <div className="ms-hid" aria-label={`${p.label} 지장간`}>{p.hidden.length ? p.hidden.map(h => h.hanja).join(' ') : ' '}</div>
                </div>
              ))}
            </div>
            <div className="ms-side">
              <p className="ms-cap">글자 위아래 작은 글씨는 십성입니다. 맨 아래 줄은 지지에 든 지장간입니다. 일주의 천간이 나를 뜻하는 일간입니다.</p>
              {v.pillars[0].branch && (() => { const k = v.pillars[0].branch!.ko, a = ANIMALS[(ZHI_KO as readonly string[]).indexOf(k)]; return a ? <p className="ms-cap">년주의 지지 {k}{josa(k, '는')} {a}띠입니다. <Link href="/fortune/zodiac">띠별 오늘의 운세 보기</Link></p> : null; })()}
              {v.alt && <p className="ms-note warn">이날은 절기가 드는 날입니다. 태어난 시각에 따라 년주와 월주가 <b>{v.alt.year} {v.alt.month}</b>일 수 있습니다. 시각을 알면 넣어서 확인하세요.</p>}
              {v.lunarWarn && <p className="ms-note warn">이 달은 한국 음력과 계산에 쓴 음력 표가 하루 다릅니다. 양력 생일을 알면 양력으로 넣어 확인하세요.</p>}
              {v.dayMoved && <p className="ms-note">시계 시각을 진태양시로 고치면 전날 밤이 됩니다. 그래서 일주를 전날로 세웠습니다.</p>}
              {v.yaja && !v.dayMoved && <p className="ms-note">밤 11시부터 자정 사이는 야자시로 봅니다. 일주는 그날 그대로 두고 시주의 천간만 다음 날 기준으로 세웠습니다.</p>}
            </div>
          </section>

          <div className="ms-pack">
          <section className="ms-card" aria-labelledby="ms-h-sip">
            <h2 id="ms-h-sip">십성 분포</h2>
            <ul className="ms-sip">
              {v.groups.map((n, i) => <li key={i} className={n === Math.max(...v.groups) ? 'top' : undefined}><b>{GROUP_KO[i]}</b><span>{GROUP_HINT[i]}</span><em>{n}</em></li>)}
            </ul>
            <p className="ms-cap">일간을 뺀 나머지 글자가 일간과 어떤 관계인지 다섯 갈래로 센 수입니다. 지지는 본기로 셉니다.</p>
          </section>

          <section className="ms-card" aria-labelledby="ms-h-el">
            <h2 id="ms-h-el">오행 분포</h2>
            <ul className="ms-bars">
              {v.dist.map((n, i) => (
                <li key={i}>
                  <span className="ms-bn">{EL_KO[i]} <small>{EL_HANJA[i]}</small></span>
                  <span className="ms-bt"><i style={{ width: `${(n / (v.hourKnown ? 8 : 6)) * 100}%`, background: EL_HEX[i] }} /></span>
                  <span className="ms-bc">{n}</span>
                </li>
              ))}
            </ul>
            <p className="ms-line">가장 많은 오행은 <b>{v.most.map(i => EL_KO[i]).join(', ')}</b>입니다.{v.none.length > 0 && <> 겉으로 드러난 글자에 <b>{v.none.map(i => EL_KO[i]).join(', ')}</b>{v.none.length > 1 ? '은' : (v.none[0] === 3 ? '은' : '는')} 없습니다.</>}</p>
            <p className="ms-cap">겉으로 드러난 {v.hourKnown ? '여덟' : '여섯'} 글자만 센 수입니다. 지장간과 계절의 무게는 넣지 않았습니다.</p>
          </section>

          <section className="ms-card" aria-labelledby="ms-h-basis">
            <h2 id="ms-h-basis">계산 근거</h2>
            <dl className="ms-kv">
              <dt>쓴 날짜</dt><dd>양력 {dateText(v.solar)}{rf.cal === 'lunar' ? ' (음력을 양력으로 바꾼 날)' : ''}</dd>
              <dt>시각</dt><dd>{v.trueTime && v.shiftMin !== null ? `시계 ${rf.time} → 진태양시 ${v.trueTime} (${shiftText(v.shiftMin)})` : '시각을 몰라 시주를 비웠습니다. 절기는 정오로 봤습니다.'}</dd>
              {v.dstMin > 0 && <><dt>서머타임</dt><dd>이날은 서머타임 기간이라 시계가 {v.dstMin}분 앞서 있었습니다. 위 보정에 들어 있습니다.</dd></>}
              <dt>절기</dt><dd>태어난 순간의 태양 황경으로 년주와 월주를 정했습니다.</dd>
              <dt>버전</dt><dd>계산 {v.engine} · 규칙 {v.profile}</dd>
            </dl>
            <a className="ms-link" href="#rules" onClick={()=>document.getElementById("rules")?.setAttribute("open","")}>계산 규칙 보기</a>
          </section>
          </div>

          </details>

          {v.daeun && (() => {
            const d = v.daeun, cur = currentBlock(d, kstYmd());
            return (
              <details className="ms-fold">
                <summary>나의 대운 {cur>=0 && d.blocks[cur] && '· 지금은 '+d.blocks[cur].ganjiKo+' 대운'}</summary>
                <section className="ms-card" aria-label="대운">
                <p className="ms-line">{d.forward ? '순행' : '역행'}입니다. 태어난 순간부터 {d.forward ? '다음' : '직전'} 절기({d.jeol.m}월 {d.jeol.d}일)까지 {d.days.toFixed(1)}일이라, 첫 대운은 태어나서 <b>{spanText(d.startYears)}</b> 뒤인 <b>{d.start.y}년 {d.start.m}월 무렵</b>에 시작합니다.</p>
                <ol className="ms-daeun">
                  {d.blocks.map((b, k) => (
                    <li key={k} className={k === cur ? 'cur' : undefined}>
                      <span>{b.from.y}년 {b.from.m}월부터<small>만 {b.age}세 무렵{k === cur ? ' · 지금' : ''}</small></span>
                      <b>{b.ganji}<small>{b.ganjiKo} · {b.star}</small></b>
                      <em>{b.head}</em>
                    </li>
                  ))}
                </ol>
                <p className="ms-cap">다른 만세력은 걸리는 해를 반올림해 대운수 {d.su}{josa(String(d.su), '으로')} 적기도 합니다. 같은 계산을 나이로 줄여 적은 값입니다.</p>
                <p className="ms-cap">열 해마다 바뀌는 큰 흐름의 주제입니다. 좋고 나쁨을 가르는 표가 아닙니다.{rf.knowTime ? '' : ' 태어난 시각을 몰라 정오로 쟀습니다. 시작 시점이 두 달까지 다를 수 있습니다.'}</p>
                </section>
              </details>
            );
          })()}

          <details className="ms-fold">
            <summary>사주 구성과 해석 근거</summary>
            <section className="ms-card" aria-label="사주 구성과 해석 근거">
            <Link className="ms-link" href={`/saju/${encodeURIComponent(v.dayMaster.slug + '-일간')}`}>{v.dayMaster.slug} 일간의 뜻과 특징</Link>
            <p className="ms-line">{v.interp.summary}</p>
            {v.interp.themes.map(t => (
              <div className="ms-theme" key={t.group}>
                <h3>{t.label}</h3>
                <dl><dt>잘 맞는 쪽</dt><dd>{t.strength}</dd><dt>살필 점</dt><dd>{t.risk}</dd><dt>해 볼 일</dt><dd>{t.action}</dd></dl>
              </div>
            ))}
            {v.interp.tensions.slice(0, 2).map(t => (
              <div className="ms-theme" key={t.title}>
                <h3>{t.title}</h3>
                <p>{t.body}</p>
                <p className="ms-cap">근거: {t.evidence}</p>
              </div>
            ))}
            <p className="ms-cap">명리는 전통 해석입니다. 앞일을 맞히는 계산이 아니므로 중요한 결정의 근거로 쓰지 마세요. 같은 명식도 학파에 따라 다르게 풉니다.</p>
            </section>
          </details>

          <div className="ms-acts">
            {savedId
              ? <p className="ms-saved" role="status">이 기기에 저장했습니다. 다른 화면에서 다시 넣지 않아도 됩니다. <button type="button" onClick={unsave}>저장 지우기</button></p>
              : res.place
                // 저장한 생년월일은 다른 화면이 한국 출생으로 계산한다. 해외 출생을 저장하면 그 화면들의 시주가 틀린다.
                ? <p className="ms-cap ms-wide">해외 출생은 이 화면에서만 계산합니다. 다른 화면은 한국 출생 기준이라 저장하지 않습니다.</p>
                : <button type="button" className="ms-btn" onClick={save}>이 기기에 내 생년월일 저장</button>}
            <button type="button" className="ms-btn" onClick={() => { setRes(null); setSavedId(''); setF(EMPTY); setPlace(null); setQ(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>다른 생일로 보기</button>
          </div>
          {reading && !rf.abroad && <ReadingOffer kind="owner" input={{birth:rf.birth,cal:rf.cal,leap:rf.cal==='lunar' && rf.leap,time:rf.knowTime?rf.time:undefined,city:rf.city,gender:rf.gender||undefined}}
              onEdit={edit} focus={reading.group===1 ? "card-money":"card-business"} />}
        </div>
      )}
    </div>
  );
}
