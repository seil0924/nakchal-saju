'use client';
import {passBirth} from '@/lib/birth-pass';
import FortunePicker from './FortunePicker';
import ReadingOffer from '@/app/_components/ReadingOffer';
import {annualFocus, months2027, newYear2027, yearScenes} from '@/lib/new-year-2027';
import { newYearPreview } from '@/lib/newyear-preview';
import styles from './NewYearPreview.module.css';
import NewYearLunar from '@/app/_components/NewYearLunar';
import BirthCity from '@/app/_components/BirthCity';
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
import { relatedSolarDate, birthDateError, type Calendar } from '@/lib/reading-input';
import { kstYmd } from '@/lib/kst';
import { gaEvent } from '@/lib/ga';

function selectCommonMonth(index:number) {
  try { sessionStorage.setItem('ns:month:2027',String(index+1)); } catch { /* 저장 제한 */ }
}

type Me = { gender?: 'M'|'F'; city?: string; birth: string; cal: Calendar; leap: boolean; time: string | null; saved: boolean };
type Props = { mode: 'day'; today: string } | { mode: 'year'; year: number; today: string };

export default function FortuneMine(props: Props) {
  const [save, setSave] = useState(false);
  const [manual, setManual] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [f, setF] = useState<{ birth: string; cal: Calendar; leap: boolean; gender?:Me["gender"];time?:string;city?:string }>({ birth: '', cal: 'solar', leap: false });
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
    if(relatedSolarDate(f.birth,f.cal,f.leap)>today){setErr('태어난 날은 오늘까지 입력할 수 있어요.');return;}
    if (save) rememberBirth(f, props.mode==='day');
    setErr(''); setMe({ ...f, leap: f.cal === 'lunar' && f.leap, time: f.time||null, saved: false });
    gaEvent('service_complete', { service, calendar: f.cal, saved_profile: false });
  }
  useEffect(() => { if (me?.saved) gaEvent('service_complete', { service, calendar: me.cal, saved_profile: true }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [me?.saved]);

  const heading = useRef<HTMLHeadingElement>(null);
  const edit = () => { setManual(true);setSave(false);setOptionsOpen(false);setMe(null);setF({birth:'',cal:'solar',leap:false}); };
  useEffect(()=>{
    if (!ready) return;
    if (me) {
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    } else if (manual) {
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    }
  },[me,manual,ready]);

  if (!ready) return <div className="ft-mine"><TigerBusy>내 운세 준비 중</TigerBusy></div>;

  if (!me || !chart) {
    return (
      <div className="ft-mine">
        <h2 className="ft-h" ref={heading} tabIndex={-1}>{props.mode==='year'?'내 일간 찾기 · 무료':'내 생년월일로 무료 풀이 보기'}</h2>
        <p className="ft-sub">{props.mode === 'day' ? '오늘, 내일, 이번 주와 이번 달까지 풀어 드려요.' : '같은 일간의 공통 운세는 12월까지 무료예요. 내 사주와 겹쳐 본 한 달도 예시로 보여 드려요.'}</p>
        <SavedBirth skip={manual || !!f.birth} action="이 정보로 보기"
          onEdit={props.mode==='year'?({birth,cal,leap,time,city,gender})=>{
            setF({birth,cal,leap,time,city,gender});setOptionsOpen(true);setManual(true);
          }:undefined} onUse={p => setMe({ ...p, time: p.time || null, saved: true })}>
        <div className="ft-seg" role="group" aria-label="달력">
          <button type="button" className={f.cal === 'solar' ? 'on' : undefined} aria-pressed={f.cal === 'solar'} onClick={() => setF(s => ({ ...s, cal: 'solar', leap: false }))}>양력</button>
          <button type="button" className={f.cal === 'lunar' && !f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && !f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: false }))}>음력</button>
          <button type="button" className={f.cal === 'lunar' && f.leap ? 'on' : undefined} aria-pressed={f.cal === 'lunar' && f.leap} onClick={() => setF(s => ({ ...s, cal: 'lunar', leap: true }))}>음력 윤달</button>
        </div>
        <DateSelect value={f.birth} onChange={b => { setErr(''); setF(s => ({ ...s, birth: b })); }} cal={f.cal} leap={f.leap} yearFrom={1920} yearTo={Number(today.slice(0, 4))} />
        {props.mode==='year'&&<details className="ny-options" open={optionsOpen} onToggle={e=>setOptionsOpen(e.currentTarget.open)}>
          <summary>태어난 시간·성별 입력 (선택)</summary>
          <p>모르면 건너뛰세요. 출생 시각과 지역에 따라 일주가 바뀔 수 있어요. 성별은 개인 보고서에서 대운을 계산할 때만 필요해요.</p>
          <label>태어난 시간<input type="time" value={f.time||''} onChange={e=>setF({...f,time:e.target.value||undefined,city:e.target.value?f.city:undefined})}/></label>
          {f.time&&<BirthCity city={f.city} onChange={city=>setF({...f,city})}/>}
          <div className="ft-seg" role="group" aria-label="성별 선택">
            {([undefined,'M','F'] as const).map((gender,i)=><button key={i} type="button" className={f.gender===gender?'on':undefined} aria-pressed={f.gender===gender} onClick={()=>setF({...f,gender})}>{['선택 안 함','남성','여성'][i]}</button>)}
          </div>
        </details>}
        <label className="ft-cap"><input type="checkbox" checked={save} onChange={e => setSave(e.target.checked)} /> 다음에도 쓸 수 있게 이 기기에 입력 정보 저장</label>
        <button type="button" className="ft-go" onClick={run}>{props.mode==='year'?'내 일간과 월별 공통 운세 보기':'내 운세 보기'}</button>
        {err && <p className="ft-err" role="alert">{err}</p>}
        </SavedBirth>
        <p className="ft-cap">무료 풀이는 이 기기에서 계산합니다. 유료 주문 시에만 입력 정보를 전송합니다.</p>
      </div>
    );
  }

  const il = ILGAN[chart.dGan];
  const who = (
    <p className="ft-who">
      <span>내 일간 <b>{il.ko}{il.el}</b> · 일지 <b>{ZHI_KO[chart.dZhi]}</b>{me.saved ? ' · 이 기기에 저장한 생년월일' : ''}</span>
      <button type="button" onClick={edit}>다른 생일로 보기</button>
    </p>
  );

  const order = {...me, time:me.time || undefined};
  const editOrder = () => {
    setF({birth:me.birth,cal:me.cal,leap:me.leap,time:me.time||undefined,city:me.city,gender:me.gender});
    setOptionsOpen(true);setManual(true);setMe(null);
  };
  if (props.mode === 'year') {
    const y = yearRead(chart.dGan, props.year);
    const tie = branchTie(chart.dZhi, 7, 'year');
    const story = newYear2027[chart.dGan];
    const [scene,reason,question]=yearScenes[chart.dGan];
    const months=months2027(chart.dGan,y);
    const focus=annualFocus(months);
    const preview=newYearPreview(chart,months);
    const previous=yearRead(chart.dGan,2026);
    const terms=['소한','입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설'];
    return (
      <div className="ft-mine">
        <h2 className="ft-h" ref={heading} tabIndex={-1}>내 {props.year}년 무료 풀이</h2>
        {who}
        {me.cal==='lunar' && <NewYearLunar birth={me.birth} leap={me.leap} choose={birth=>{
          setMe({...me,birth,cal:'solar',leap:false,saved:false});
        }}/>}
        <section className="reading-text ny-reading">
          <p className="rt-key">{il.slug} 일간 · 정미년</p>
          <h2>{scene}</h2>
          <p>{reason}</p>
          <div className="ny-compare">
            <span>2026 병오년<b>{previous.stemStar} · {previous.branchStar}</b></span>
            <span aria-hidden="true">→</span>
            <span>2027 정미년<b>{y.stemStar} · {y.branchStar}</b></span>
          </div>
          <h3>사업운 · {story.title}</h3><p>{story.work}</p>
          <h3>금전운</h3><p>{story.money}</p>
          <h3>계약과 사람</h3><p>{story.contract}</p>
          <blockquote><b>그 자리에서 이렇게 물어보세요</b>{question}</blockquote>
          <p className="rt-reason"><b>왜 이렇게 읽을까요?</b>
            {il.slug} 일간이 정미년의 불인 정화(丁)를 만나면 {y.stemStar}, 미(未) 속 중심 기운인 기토(己)를 만나면 {y.branchStar}입니다. {tie?.line}
          </p>
          <a className={styles.jump} href="#my-month-preview">내 사주로 {preview.month}월 더 깊이 보기 · 무료 ↓</a>
        </section>
        <h2 className="ft-h" id="my-months">{il.slug} 일간 · 월별 공통 운세</h2>
        <FortunePicker columns={4} monthList onChoose={selectCommonMonth} label="일간별 공통 운세" choices={months.map((_,i)=>({id:'ny-month-'+(i+1),label:(i+1)+'월'}))}>
          {months.map((m,i) => <article className="ft-month" key={m.from}>
            <span>{m.from} {terms[i]}부터 · {m.ganjiKo}월 · {m.star}</span>
            <h3>{m.title}</h3><p>{m.line} {m.action}</p>
            {!i && <p className="ft-k">1월 1~4일은 경자월입니다.</p>}
          </article>)}
        </FortunePicker>
        <details className="ft-complement">
          <summary>돈과 계약을 살필 달 찾기</summary>
          <nav className="ny-focus" aria-label="관심 있는 달로 바로가기">
          <h2 className="ft-h">2027년, 언제 무엇을 살필까요?</h2>
          <p>입춘 뒤에 각 기운이 달의 윗글자로 나타나는 시기예요. 날짜를 누르면 그달의 풀이로 갑니다.</p>
          {focus.map(f=><div key={f.star}>
            <h3>{f.label} · {f.star}</h3><p>{f.meaning}</p>
            {f.all.map(m=><a key={m.month} href={'#ny-month-'+m.month}>{m.from} {terms[m.month-1]}부터 ↓</a>)}
          </div>)}
          </nav>
        </details>
        <section className={styles.preview} id="my-month-preview" aria-labelledby="my-month-heading" tabIndex={-1}>
          <p className={styles.kicker}>한 달 무료 예시 · {preview.from}부터 {preview.ganji}월</p>
          <h2 id="my-month-heading">{preview.question}</h2>
          <p>{preview.basis.split(/([가-힣]\([^)]+\)[과와이가에])/).map((part,i) =>
            i%2 ? <span className={styles.word} key={i}>{part}</span> : part)} {preview.reading}</p>
          <p className={styles.scene}>{preview.scene}</p>
          <p className={styles.note}>위 날짜는 절기월의 시작일입니다. 실제 계약과 입금은 약정한 날짜를 기준으로 보세요.</p>
        </section>
        <Link className={styles.jump} href="/reading?cat=newyear&bp=1" onClick={()=>passBirth({...order,skipSave:true})}>개인 리포트 1·2월 먼저 읽기 · 무료 →</Link>
        <ReadingOffer kind="newyear" input={order} title={preview.offer} onEdit={editOrder}>
          <div className={styles.scope}>
            <p>
              {me.time?'출생 시각까지 여덟 글자를 봅니다.':'출생 시각이 없어 생년월일 여섯 글자로 봅니다.'}
              {' '}{!me.gender?'성별을 선택하지 않아 대운은 제외됩니다.':
                me.time?'대운이 시작됐다면 정미년과 함께 풉니다.':'대운이 시작됐다면 대략적인 시기를 함께 봅니다.'}
            </p>
            <button type="button" onClick={editOrder}>시간·출생지·성별 수정하기</button>
          </div>
        </ReadingOffer>
        <div className="ny-back"><a href="#my-fortune">내 신년운세 처음으로 ↑</a></div>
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
      <h2 className="ft-h" ref={heading} tabIndex={-1}>내 오늘의 운세 · 무료</h2>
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
      <details className="ft-complement" id="my-week">
        <summary>내일과 이번 주, 이번 달 무료 풀이 보기</summary>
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
      </details>
      <ReadingOffer kind="dates" input={order} onEdit={editOrder} />
      <p className="ft-cap">일간과 일지로 본 풀이입니다. 여덟 글자 전체는 <Link href="/manse">무료 만세력</Link>에서 볼 수 있습니다.</p>
    </div>
  );
}
