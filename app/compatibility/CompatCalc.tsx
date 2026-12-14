'use client';
import ReadingOffer from '@/app/_components/ReadingOffer';
import { relatedSolarDate } from '@/lib/reading-input';
import SavedBirth, { RememberChoice } from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
// 두 사람 궁합(2026-12-08, 기획서 15번). 이 화면에서만 계산한다. 두 사람의 생년월일을 서버로 보내지 않고 주소에도 싣지 않는다.
// 점수를 내지 않는다. 닮은 점, 다른 점, 함께 이야기할 질문을 적는다.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { EL_HEX, GAN_EL } from '@/lib/manse-core';
import { compat, compatError, KINDS, EL_KO, type Kind, type Birth, type Compat, type Side } from '@/lib/compat';
import { gaEvent } from '@/lib/ga';
import '@/app/manse/manse.css';
import './compat.css';

const EMPTY: Birth = { birth: '', cal: 'solar', leap: false };

function Who({ title, v, onChange }: { title: string; v: Birth; onChange: (b: Birth) => void }) {
  return (
    <fieldset className="ms-f">
      <legend>{title}</legend>
      <div className="ms-seg" role="group" aria-label={`${title} 달력`}>
        <button type="button" className={v.cal === 'solar' ? 'on' : undefined} aria-pressed={v.cal === 'solar'} onClick={() => onChange({ ...v, cal: 'solar', leap: false })}>양력</button>
        <button type="button" className={v.cal === 'lunar' && !v.leap ? 'on' : undefined} aria-pressed={v.cal === 'lunar' && !v.leap} onClick={() => onChange({ ...v, cal: 'lunar', leap: false })}>음력</button>
        <button type="button" className={v.cal === 'lunar' && v.leap ? 'on' : undefined} aria-pressed={v.cal === 'lunar' && v.leap} onClick={() => onChange({ ...v, cal: 'lunar', leap: true })}>음력 윤달</button>
      </div>
      <DateSelect value={v.birth} onChange={b => onChange({ ...v, birth: b })} cal={v.cal} leap={v.leap} yearFrom={1920} />
    </fieldset>
  );
}
function Person({ label, s }: { label: string; s: Side }) {
  return (
    <div className="cp-person">
      <p className="cp-lab">{label}</p>
      <p className="cp-dm"><b style={{ background: EL_HEX[GAN_EL[s.dGan]] }}>{s.ilgan.hanja}</b><span><strong>{s.ilgan.ko}{s.ilgan.el}</strong>{s.ilgan.image}</span></p>
      <p className="cp-pil">{s.pillars.map((p, i) => <span key={i}>{['년', '월', '일'][i]} {p}<small>{s.pillarsKo[i]}</small></span>)}</p>
    </div>
  );
}

export default function CompatCalc() {
  const [remember, setRemember] = useState(true);
  const [kind, setKind] = useState<Kind>('love');
  const [a, setA] = useState<Birth>(EMPTY);
  const [b, setB] = useState<Birth>(EMPTY);
  const [res, setRes] = useState<{ c: Compat; kind: Kind; owner: Birth; partner: string } | null>(null);
  const [err, setErr] = useState('');
  const [resetCount, setResetCount] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const edit = () => {
    setRes(null);
    requestAnimationFrame(()=>form.current?.querySelector('select')?.focus());
  };
  const otherBirth = useRef<HTMLDivElement>(null);



  useEffect(() => {
    if (!res) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  }, [res]);

  useEffect(() => {
    if (resetCount === 0) return;
    const year = otherBirth.current?.querySelector('select');
    year?.focus({ preventScroll: true });
    year?.scrollIntoView({ block: 'center' });
  }, [resetCount]);

  function run() {
    const A = { ...a, leap: a.cal === 'lunar' && a.leap }, B = { ...b, leap: b.cal === 'lunar' && b.leap };
    const bad = compatError(A, B);
    if (bad) { setErr(bad); return; }
    const c = compat(A, B, kind);
    if (!c) { setErr('계산하지 못했습니다. 날짜를 다시 골라 주세요.'); return; }
    if (remember) rememberBirth(A, true);
    setErr(''); setRes({ c, kind, owner:A, partner:relatedSolarDate(B.birth,B.cal,B.leap) });
    gaEvent('service_complete', { service: 'compatibility', kind });   // 생년월일은 보내지 않는다
  }
  const c = res?.c;
  const names = (xs: number[]) => xs.map(e => EL_KO[e]).join(', ');

  return (
    <div className="ms">
      <div className="ms-form" ref={form}>
        <fieldset className="ms-f">
          <legend>어떤 사이인가요</legend>
          <div className="cp-kinds" role="group" aria-label="관계">
            {KINDS.map(k => <button type="button" key={k.key} className={kind === k.key ? 'on' : undefined} aria-pressed={kind === k.key} onClick={() => {setRes(null);setKind(k.key);}}>{k.label}</button>)}
          </div>
        </fieldset>
        <SavedBirth skip={!!a.birth} onUse={({ birth, cal, leap }) => { setRes(null); setErr(''); setA({ birth, cal, leap }); }} />
        <Who title="내 생년월일" v={a} onChange={v => { setRes(null); setErr(''); setA(v); }} />
        <RememberChoice checked={remember} change={setRemember} />
        <p className="ms-cap">상대 생일은 이 기기의 생일 목록에 저장하지 않아요.</p>
        <div ref={otherBirth}>
          <Who key={resetCount} title="상대 생년월일" v={b} onChange={v => { setRes(null); setErr(''); setB(v); }} />
        </div>
        <button type="button" className="ms-go" onClick={run}>궁합 보기</button>
        {err && <p className="ms-err" role="alert">{err}</p>}
        <p className="ms-assure">상대의 생년월일은 본인이 알려 준 경우에만 넣어 주세요. 무료 풀이는 이 기기에서 계산합니다. 유료 주문 시에만 입력 정보를 전송합니다.</p>
      </div>

      {c && res && (
        <div className="ms-out">
          <h2 className="ms-result-heading" ref={heading} tabIndex={-1}>궁합 결과</h2>
          <section className="ms-card" aria-labelledby="cp-h-two">
            <h2 id="cp-h-two">두 사람의 일간</h2>
            <div className="cp-two"><Person label="나" s={c.me} /><Person label="상대" s={c.you} /></div>
            <p className="ms-cap">태어난 시각은 받지 않았습니다. 년주, 월주, 일주 세 기둥만 봤습니다.</p>
          </section>
          <section className="ms-card" aria-labelledby="cp-h-stem">
            <h2 id="cp-h-stem">일간으로 본 사이</h2>
            <p className="cp-big">{c.stem.head}</p>
            <p className="ms-line">{c.stem.body}</p>
            {c.ganHap && <p className="ms-note">{c.ganHap}</p>}
          </section>
          <section className="ms-card" aria-labelledby="cp-h-life">
            <h2 id="cp-h-life">생활에서 맞는 정도</h2>
            <p className="ms-line">{c.branch ? c.branch.line : `두 사람의 일지는 합도 충도 아닌 자리입니다. ${c.branchEl}`}</p>
            {(c.give.length > 0 || c.take.length > 0) && (
              <p className="ms-note">
                {c.take.length > 0 && <>내게 없는 {names(c.take)} 기운을 상대가 많이 가졌습니다. </>}
                {c.give.length > 0 && <>상대에게 없는 {names(c.give)} 기운을 내가 많이 가졌습니다. </>}
                서로 모자란 쪽을 채워 줄 수 있는 짝으로 읽습니다.
              </p>
            )}
          </section>
          <section className="ms-card" aria-labelledby="cp-h-tti">
            <h2 id="cp-h-tti">띠로 본 사이</h2>
            <p className="ms-line">{c.tti.line}</p>
            <p className="ms-cap">띠는 년주의 지지로 봤습니다. 입춘 전에 태어났다면 앞 해의 띠입니다. 띠는 태어난 해 하나만 보므로 크게 묶어 읽는 풀이입니다.</p>
          </section>
          <section className="ms-card" aria-labelledby="cp-h-talk">
            <h2 id="cp-h-talk">함께 이야기해 볼 것</h2>
            <ol className="cp-talk">{c.talk.map(q => <li key={q}>{q}</li>)}</ol>
            {c.note && <p className="ms-note warn">{c.note}</p>}
            <p className="ms-cap">명리는 전통 해석입니다. 상대의 마음이나 두 사람의 앞날을 맞히는 계산이 아닙니다. 관계의 결정은 두 사람이 나눈 이야기로 하세요.</p>
          </section>
          {res.kind==='partner' || res.kind==='work'
            ? <ReadingOffer kind="pair" input={res.owner} partner={res.partner} onEdit={edit} />
            : <ReadingOffer kind="owner" input={res.owner} title="내 사주만 보면, 혼자 일할 때 어떤 강점이 있을까요?" onEdit={edit} />}
          <div className="ms-acts">
            <button type="button" className="ms-btn" onClick={() => {
              setRes(null);
              setErr('');
              setB(EMPTY);
              setResetCount((count) => count + 1);
            }}>다른 사람과 보기</button>
            <Link className="ms-btn cp-linkbtn" href="/manse">내 만세력 보기</Link>
          </div>
        </div>
      )}
    </div>
  );
}
