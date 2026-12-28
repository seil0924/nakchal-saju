'use client';
import SavedBirth from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
import { TigerBusy } from '@/app/_components/TigerMotion';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import DateSelect from '@/app/_components/DateSelect';
import { BUSINESS_TOPICS, businessBirthError, isBusinessSheet, type BusinessTopic } from '@/lib/business-reading';
import { PARTNER_EXCERPT, PARTNER_QUESTIONS } from '@/lib/partnership-reading';
import { businessSaveKey, passBusinessBirth, savedBusiness, type SavedBusiness } from '@/lib/business-device';
import type { Calendar } from '@/lib/reading-input';
import { CAT_INFO } from '@/lib/report-categories';
import { gaEvent } from '@/lib/ga';
import { kstYmd } from '@/lib/kst';
import { shareLink } from '@/lib/share-client';

const topics = Object.keys(BUSINESS_TOPICS) as BusinessTopic[];
const note = '생년월일로 본 명리 풀이입니다. 입찰 조건과 투찰 금액은 공고와 산출 자료를 기준으로 확인하세요.';
export default function BusinessReading() {
  const router = useRouter();
  const [topic, setTopic] = useState<BusinessTopic>('annual');
  const [self, setSelf] = useState(false);
  const [birth, setBirth] = useState('');
  const [cal, setCal] = useState<Calendar>('solar');
  const [leap, setLeap] = useState(false);
  const [reading, setReading] = useState<SavedBusiness | null>(null);
  const [saved, setSaved] = useState<SavedBusiness | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);
  const started = useRef(false);
  const currentDay = kstYmd();

  function opened(value: SavedBusiness) {
    setReading(value); setTopic(value.sheet.topic); setBirth(value.input.birth);
    setCal(value.input.cal); setLeap(value.input.leap); setNotice(''); setError('');
    requestAnimationFrame(() => heading.current?.focus());
  }
  useEffect(() => {
    const value = savedBusiness();
    setSaved(value);
    if (window.location.hash === '#saved' && value) { opened(value); gaEvent('business_reopen', { topic: value.sheet.topic }); }
  }, []);
  function start() {
    if (!started.current) { gaEvent('business_start', { place: 'business' }); started.current = true; }
  }
  async function generate(e: FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    start();
    const input = { birth, cal, leap: cal === 'lunar' && leap };
    const problem = businessBirthError(input, currentDay);
    if (problem) {
      setError(problem);
      const selects = Array.from(document.querySelectorAll<HTMLSelectElement>('.br-date select'));
      (selects.find(el => !el.value) || selects[0])?.focus(); return;
    }
    inFlight.current = true; setBusy(true); setError(''); setNotice('');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('/api/business', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, topic }), signal: controller.signal });
      const data = await res.json();
      if (!res.ok || !isBusinessSheet(data)) throw new Error();
      if (self) rememberBirth(input, true);
      opened({ input, sheet: data }); gaEvent('business_result', { topic });
    } catch { setError('풀이를 불러오지 못했습니다. 입력한 내용은 그대로 있으니 다시 눌러 주세요.'); }
    finally { clearTimeout(timer); inFlight.current = false; setBusy(false); }
  }
  function save() {
    if (!reading) return;
    try {
      localStorage.setItem(businessSaveKey(), JSON.stringify(reading)); setSaved(reading);
      setNotice('저장했습니다. 이 브라우저의 내 사주 보관함에서 다시 열 수 있습니다.');
      gaEvent('business_save', { topic: reading.sheet.topic });
    } catch { setNotice('이 브라우저에서는 기기에 저장할 수 없습니다. 인쇄나 공유를 이용해 주세요.'); }
  }
  function remove() {
    try {
      localStorage.removeItem(businessSaveKey()); setSaved(null); setNotice('이 기기에 저장한 사업운을 지웠습니다.');
    } catch { setNotice('저장한 풀이를 지우지 못했습니다. 다시 시도해 주세요.'); }
  }
  function edit() {
    setSelf(false); setReading(null); setNotice(''); setError(''); started.current = false;
    requestAnimationFrame(() => formHeading.current?.focus());
  }
  const sheet = reading?.sheet;
  const choice = BUSINESS_TOPICS[sheet?.topic ?? topic];
  const partnership = sheet?.partnership;
  const alreadySaved = !!reading && !!saved && JSON.stringify(reading) === JSON.stringify(saved);
  const price = CAT_INFO[choice.cat].price.toLocaleString('ko-KR') + '원';
  const nextReading = sheet && reading && <section className="br-deeper">
    {partnership && <p className="br-eyebrow">이번 협정 상대까지 함께 보면</p>}
    <h2>{partnership ? PARTNER_QUESTIONS[partnership.focusId] : choice.product + '으로 이어 보기'}</h2>
    <p><b>무료로 볼 내용</b> {choice.free}</p>
    <p><b>선택 구매 · {price} 1회</b> {choice.paid}</p>
    {partnership && <details className="br-disclosure" onToggle={e => {
      if (e.currentTarget.open) gaEvent('business_excerpt_view', { topic: sheet.topic, cat: choice.cat });
    }}>
      <summary>{price} 풀이 한 대목 미리 읽기</summary>
      <p className="br-eyebrow">두 회사 모두 주도권을 잡으려는 조합의 예시</p>
      <p>{PARTNER_EXCERPT}</p>
    </details>}
    {sheet.topic === 'partner' && <p>대표님의 생일과 함께 봅니다. 동업은 상대 대표의 생년월일, 협정은 상대 회사의 설립일을 준비해 주세요.</p>}
    <button type="button" className="br-primary" onClick={() => {
      const params = new URLSearchParams({ cat: choice.cat, from: 'business', q: partnership?.focusId ?? sheet.topic });
      const id = passBusinessBirth(reading.input); if (id) params.set('h', id);
      gaEvent('business_detail', { topic: sheet.topic, cat: choice.cat }); router.push('/reading?' + params);
    }}>{partnership ? '상대와의 기본 궁합 무료로 보기' : choice.product + ' 기본 풀이 보기 →'}</button>
  </section>;

  return <main className="br-main">
    {!sheet && <header className="br-intro">
      <h1 tabIndex={-1} ref={formHeading}>대표님 사업운 한 장</h1>
      <p>입찰을 준비하며 궁금했던 질문을 골라 보세요. 대표님의 생년월일로 사업 성향과 올해의 흐름을 무료로 풀어드립니다.</p>
      {saved && <button type="button" className="br-text" onClick={() => { opened(saved); gaEvent('business_reopen', { topic: saved.sheet.topic }); }}>저장한 사업운 다시 보기 →</button>}
    </header>}
    {!sheet && <form onSubmit={generate} onChange={start}>
      <fieldset className="br-field" disabled={busy}><legend>무엇이 궁금하세요?</legend>
        {topics.map(key => <label className="br-choice" key={key}><input type="radio" name="concern" checked={topic === key} onChange={() => setTopic(key)} />{BUSINESS_TOPICS[key].question}</label>)}
      </fieldset>
      <fieldset className="br-field" disabled={busy}><legend>대표님의 생년월일</legend>
        <p>담당자가 대신 보는 경우에도 대표님의 생일을 넣어 주세요. 태어난 시간은 몰라도 됩니다.</p>
        <SavedBirth skip={!!birth} onUse={p => { setBirth(p.birth); setCal(p.cal); setLeap(p.leap); setError(''); }} />
        <div className="br-options">{(['solar', 'lunar'] as const).map(v => <label key={v}><input type="radio" name="calendar" checked={cal === v} onChange={() => { setCal(v); setLeap(false); setError(''); }} />{v === 'solar' ? '양력' : '음력'}</label>)}</div>
        {cal === 'lunar' && <div className="br-options">{[false, true].map(v => <label key={String(v)}><input type="radio" name="leap" checked={leap === v} onChange={() => { setLeap(v); setError(''); }} />{v ? '윤달' : '평달'}</label>)}</div>}
        <div className="br-date"><DateSelect value={birth} onChange={setBirth} yearFrom={1900} yearTo={Number(currentDay.slice(0, 4))} cal={cal} leap={leap} /></div>
        <label className="br-choice"><input type="checkbox" checked={self} onChange={e => setSelf(e.target.checked)} />내 생일로 저장해 다른 화면에서 사용하기</label>
      </fieldset>
      {error && <p role="alert" className="br-error">{error}</p>}
      <button data-visit-click="run_free" className="br-primary" disabled={busy}>{busy ? <TigerBusy>풀이를 불러오는 중…</TigerBusy> : '무료 사업운 한 장 보기'}</button>
    </form>}
    {sheet && reading && <>
      <article className="br-sheet">
        <header><p>낙찰사주 · {sheet.asOf.replace(/-/g, '. ')} 기준</p><h1 ref={heading} tabIndex={-1}>대표님 사업운 한 장</h1></header>
        <section className="br-answer"><h2>{choice.question}</h2><p className={partnership ? 'br-lead' : undefined}>{sheet.answer}</p>
          {partnership && <>
            <p>{partnership.detail}</p><p>{partnership.action}</p>
            <details className="br-disclosure"><summary>내 사주의 어떤 점을 읽었나요?</summary><p>{partnership.basis}</p></details>
          </>}
        </section>
        <dl><dt>대표님의 사업 성향</dt><dd><strong>{sheet.name}</strong> · {sheet.nature}</dd>
          <dt>일할 때 드러나는 강점</dt><dd>{sheet.strong}</dd>
          <dt>조심할 점</dt><dd>{sheet.watch}</dd>
          <dt>{sheet.asOf.slice(0, 4)}년 사업 흐름</dt><dd>{sheet.annual}</dd></dl>
        <p className="br-footnote">{note}</p>
      </article>
      {partnership && nextReading}
      <section className="br-actions" aria-label="풀이 보관과 공유">
        <div className="br-buttons"><button type="button" data-visit-click="print" onClick={() => { gaEvent('business_print', { topic: sheet.topic }); window.print(); }}>한 장 인쇄</button>
          <button type="button" data-visit-click="share" onClick={() => { gaEvent('business_share', { topic: sheet.topic }); void shareLink({ title: '대표님 사업운 한 장', text: ['[낙찰사주] 대표님 사업운 한 장 · ' + sheet.asOf, choice.question, sheet.answer, ...(partnership ? [partnership.detail, partnership.action] : []), '사업 성향 · ' + sheet.name, '강점 · ' + sheet.strong, '조심할 점 · ' + sheet.watch, sheet.asOf.slice(0, 4) + '년 사업 흐름 · ' + sheet.annual, note].join('\n'), url: window.location.origin + '/business' }); }}>풀이 공유</button>
        </div>
        <p>생년월일과 풀이 한 장을 이 브라우저에 저장하면 보관함에서 다시 볼 수 있습니다. 공용 컴퓨터에서는 인쇄나 공유를 이용하세요.</p>
        <button type="button" disabled={alreadySaved} onClick={save}>{alreadySaved ? '이 기기에 저장됨' : saved ? '이 풀이로 바꾸어 저장' : '이 기기에 저장'}</button>
        {alreadySaved && <><Link className="br-vault" href="/vault">보관함 열기</Link><button type="button" className="br-text" onClick={remove}>저장한 풀이 지우기</button></>}
        {notice && <p className="br-notice" role="status">{notice}</p>}
      </section>
      {!partnership && nextReading}
      <button className="br-text" type="button" onClick={edit}>다른 질문이나 생년월일로 보기</button>
    </>}
  </main>;
}
