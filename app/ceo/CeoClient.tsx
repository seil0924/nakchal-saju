'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { TigerScene, TigerLoader, LuckyCoin } from '@/app/_components/TigerMotion';
import CeoRoleReading, { type CeoBirth } from '@/app/_components/CeoRoleReading';
import {useOwnerStage} from '@/app/_components/OwnerStagePicker';
import SavedBirth, { RememberChoice } from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
import { readBirthPass } from '@/lib/birth-pass';
import type { CeoRoleIntro } from '@/lib/interpretation-copy';
import type { TyPick, shortlist } from '@/lib/tycoon';
import { birthDateError, readNumericBirth, relatedSolarDate } from '@/lib/reading-input';
import { kstYmd } from '@/lib/kst';
import type { founderTeaser } from '@/lib/founder-chapter';
import { founderLens } from '@/lib/founder-lens';
import { josa } from '@/lib/josa';
import InviteShare from '@/app/_components/InviteShare';
import MoonSky from '@/app/_components/MoonSky';
import type {MatchInvite} from '@/lib/invitation';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { gaEvent } from '@/lib/ga';
import { useEntryJourney } from '@/app/_components/FunnelObserver';
import HomePurchase from '@/app/_components/HomePurchase';
import type { PaidPreview } from '@/lib/paid-preview';
import '@/app/_components/easy-reading.css';
import { topicFocus, ownerTopics } from '@/lib/owner-topics';
import FounderSearch from './FounderSearch';
import type { FounderDirectory } from '@/lib/founder-search';
import FounderLens, { MatchInsight } from './FounderLens';
import { trioCard } from './trio-card';
import './twin.css';

type Twin = {
  input: CeoBirth; type: string;
  myPills: string; myDist: number[]; me: number;
  leadership: { careers: Record<string,string>; comparison: ReturnType<typeof founderTeaser>; delegation: CeoRoleIntro; examples: Record<string,PaidPreview> };
  picks: ReturnType<typeof shortlist>;
};
type Pool = keyof Twin['picks'];
const pools = { all: '전체', korea: '국내', global: '해외', challenge: '지정 비교' };
const LV = (level: TyPick['level']) => level === 'twin' ? '닮은 사주' : level === 'near' ? '가까운 사주' : '사주 비교';
const questions = [
  ['누가 맡을지 정한다', '거래처가 바라는 결과를 한 장으로 그려 보여 주세요.', '새 일을 맡기 전에 기존 주문의 납기는 누가 챙길까요?', 'partner', '내 역할과 위임할 일'],
  ['사람을 설득한다', '첫 설명을 들은 사람이 어떤 말에 반응했는지 기록해 보세요.', '열기를 실제 주문으로 이어갈 다음 약속이 정해졌나요?', 'contract', '구두 약속을 계약으로 옮길 때'],
  ['단골 주문을 챙긴다', '다시 주문한 이유를 물어보세요. 다음 상품의 첫 단서가 될 수 있어요.', '오래된 고객에게도 지금의 원가를 반영한 가격을 받고 있나요?', 'money', '견적에서 놓치기 쉬운 비용'],
  ['단가와 조건부터 본다', '협상 중 바꿀 수 있는 조건과 꼭 지킬 조건을 하나씩 정해 두세요.', '가격을 조정하는 대신 납기나 수량을 바꿀 여지도 있나요?', 'contract', '협상할 때 확인할 조건'],
  ['다른 길을 찾는다', '고객이 이미 써 본 방법을 물어보세요. 불편했던 지점이 내 제안의 출발점이에요.', '후보를 더 찾는 동안 첫 제안에 답할 시한을 놓치고 있지는 않나요?', 'business', '내 강점을 살릴 다음 일감'],
] as const;

function Evidence({ item, data }: { item: TyPick; data: Twin }) {
  const same = item.rows.filter(r => r.same);
  const diff = item.rows.find(r => !r.same && r.me !== r.them);
  const delta = data.myDist.map((n, i) => Math.abs(n - item.tyDist[i]));
  const i = delta.indexOf(Math.max(...delta));
  return <details className="tw-proof">
    <summary>여섯 항목을 나란히 비교하기</summary>
    <p>{same.length ? <><b>{same.map(r => r.label).join('·')}</b>에서 공통점이 보여요. </> : '여섯 항목에 공통점은 없어요. '}
      {delta[i] ? <>가장 큰 차이 중 하나는 <b>{'목화토금수'[i]}</b> 기운이에요. 나는 {data.myDist[i]}자리, 상대는 {item.tyDist[i]}자리예요.</> :
        diff ? <>{diff.label} 항목에서 나는 {diff.me}, 상대는 {diff.them}{josa(diff.them,'으로')} 갈려요.</> : '여섯 글자에 담긴 오행의 개수도 모두 같아요.'}</p>
    <table><caption>두 사람의 사주 비교</caption>
      <thead><tr><th scope="col">비교 항목</th><th scope="col">나</th><th scope="col">{item.name}</th></tr></thead>
      <tbody>{item.rows.map(r => <tr key={r.key} className={r.same ? 'shared' : ''}>
        <th scope="row">{r.label}{r.same && <span aria-label="공통"> ✓</span>}</th><td>{r.me}</td><td>{r.them}</td>
      </tr>)}</tbody>
    </table>
    <details><summary>여섯 항목과 순위를 정하는 법</summary>
      <p>공개 출생일을 바탕으로 두 사람 모두 연·월·일 세 기둥만 비교해요. 일간의 오행과 음양, 가장 많고 적은 오행, 일간을 제외한 주요 십성은 동률인 항목까지 같아야 한 점이에요. 신살은 하나 이상 겹쳐야 한 점이에요.</p>
      <p>일치 수가 같으면 공동 순위예요. 오행별 개수 차이의 합이 작은 순서로 세 명까지 보여드려요. 국내·해외를 골라도 표시한 순위는 전체 {item.total}명 기준이에요. 인물의 실제 성격이나 성공 가능성을 뜻하지 않아요.</p>
    </details>
  </details>;
}

function FounderPreview({ data, selected }: { data: Twin; selected: TyPick }) {
  // 탐색 중인 사람이나 지정한 상대와 관계없이 유료 7장은 전체 순위 첫 인물이 기준이다.
  const best = data.picks.all[0];
  const preview = data.leadership.comparison;
  const starting = data.input.ownerStage === 'starting';
  return <aside id="ceo-comparison" className="tw-sample" tabIndex={-1} aria-labelledby="tw-sample-title">
    <span>대표 사주 제7장 · 무료 미리보기</span>
    <h2 id="tw-sample-title">{best.name}, {preview.title}</h2>
    <p>“{preview.question}”</p>
    <p>전체 {best.tied ? '공동 ' : ''}1위 <b>{best.name}</b>의 사업 방식에서 {starting?'첫 주문을 받을 때':'지금 하는 일에'} 써 볼 방법과 내 사주에서 조심할 점을 이어서 풀어요.</p>
    {best.slug !== selected.slug && <small>선택하신 {selected.name}{josa(selected.name,'은')} 무료 비교 대상입니다. 대표 사주 제7장에는 {best.name} 한 명의 사례가 실려요.</small>}
  </aside>;
}

export default function CeoTwin({ directory,invite }: { directory:FounderDirectory;invite?:MatchInvite }) {
  const [remember, setRemember] = useState(true);
  const [manual, setManual] = useState(false);
  const [ready,setReady] = useState(false);
  const [digits, setDigits] = useState('');
  const [prefill, setPrefill] = useState<CeoBirth>();
  const [lunar, setLunar] = useState(false);
  const [leap, setLeap] = useState(false);
  const mode=useOwnerStage();
  const [data, setData] = useState<Twin | null>(null);
  const [pool, setPool] = useState<Pool>('all');
  const [choice, setChoice] = useState(0);
  const [habit, setHabit] = useState<number | null>(null);
  const quiz = useRef<HTMLDetailsElement>(null);
  const [challenge, setChallenge] = useState(invite?.slug ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const started = useRef(false);
  const result = useRef<HTMLElement>(null);
  const list = data && (pool === 'challenge' ? (data.picks.challenge ? [data.picks.challenge] : []) : data.picks[pool]);
  const selected = list?.[choice];
  const res = data && selected && { ...data, ...selected, tyPills: selected.pills };
  const total = Object.keys(directory).length;
  const reveal = useRef<HTMLElement>(null);
  const failure = useRef<HTMLParagraphElement>(null);
  function showAll() {
    setChoice(0);
    setPool('all');
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll:true });
      result.current?.scrollIntoView({ block:'start' });
    });
  }
  function selectFromComparison(i: number) {
    setChoice(i);
    requestAnimationFrame(() => {
      reveal.current?.focus({ preventScroll:true });
      reveal.current?.scrollIntoView({ block:'start' });
    });
  }
  function fillBirth(input: CeoBirth) {
    setPrefill(input);
    setDigits(readNumericBirth(input.birth).digits);
    setLunar(input.cal === 'lunar');
    setLeap(input.leap);
    setRemember(!input.skipSave);
  }
  function submitBirth() {
    const birth = readNumericBirth(digits).date;
    const cal = lunar ? 'lunar' : 'solar';
    const same = prefill && prefill.birth === birth && prefill.cal === cal && prefill.leap === (lunar && leap);
    void run({ ...(same ? prefill : {}), ownerStage:mode.stage, other:prefill?.other, skipSave: remember && !prefill?.other ? undefined : true, birth, cal, leap: lunar && leap });
  }
  const journey = useEntryJourney('ceo', data ? [data.input.birth, data.input.cal, data.input.leap, data.input.time, data.input.city].join('|') : null,data?.input.ownerStage);
  const related = habit === null ? null : questions[habit];
  const purchaseFocus = related && related[3]!=='partner' ? topicFocus(related[3]) : 'ceo-role';
  const purchaseTopic = purchaseFocus==='ceo-role' ? '역할 분담' : ownerTopics.find(t=>t[0]===related?.[3])![1];

  async function run(input: CeoBirth, target = challenge) {
    if (!input.ownerStage && !mode.requireStage()) return;
    const ownerStage=input.ownerStage ?? mode.stage;
    const invalid = birthDateError(input.birth, input.cal, input.leap);
    if (invalid || relatedSolarDate(input.birth, input.cal, input.leap) > kstYmd()) {
      setErr(!input.birth ? '생년월일을 숫자 8자리로 입력해 주세요.' : invalid || '오늘까지의 생년월일을 입력해 주세요.');
      return;
    }
    setBusy(true); setErr('');
    try {
      const { birth, cal, leap, city, time } = input;
      const r = await fetch('/api/twin', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ birth, cal, leap, time, city, target, ownerStage, gender: input.gender }) });
      if (!r.ok) throw new Error();
      const response = await r.json();
      setChoice(0); setHabit(null); setPool(response.picks.challenge ? 'challenge' : 'all');
      setData({ ...response, input:{...input,ownerStage} });
      if (!data) rememberBirth(input, true);
      gaEvent('founder_result', { entry: invite && target===invite.slug ? 'invitation' : response.picks.challenge ? 'challenge' : 'test' });
    } catch { setErr('비교 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setReady(true);
    if(invite){gaEvent('invite_landing');return;}
    const key = new URLSearchParams(location.search).get('challenge');
    if (key && Object.prototype.hasOwnProperty.call(directory, key)) { setChallenge(key); return; }
    const input = readBirthPass(location.search);
    if (input) {
      fillBirth(input);
      window.history.replaceState(window.history.state, '', '/ceo');
      if(input.ownerStage) { mode.select(input.ownerStage); void run(input); }
    }
  }, []);
  useEffect(() => {
    if (data) { result.current?.focus({ preventScroll: true }); result.current?.scrollIntoView({ block: 'start' }); }
  }, [data]);
  useEffect(() => {
    if (!err || busy) return;
    const message = failure.current;
    message?.focus({ preventScroll:true });
    message?.scrollIntoView({ block:'center' });
  }, [err,busy]);

  async function drawCard(): Promise<Blob | null> {
    if (!res) return null;
    const lens = founderLens(res);
    const W = 1080, H = 1350, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); if (!x) return null;
    const tiger = new Image();
    tiger.src = '/tiger/team.webp';
    await Promise.allSettled([document.fonts.load('80px Jua'), document.fonts.load('700 32px "Pretendard GOV"'), tiger.decode()]);
    const serif = 'Jua, serif', sans = '"Pretendard GOV", sans-serif';
    x.fillStyle = '#f1f6fb'; x.fillRect(0, 0, W, H);
    if (tiger.naturalWidth) {
      x.save();
      const tigerHeight = 345 * tiger.naturalHeight / tiger.naturalWidth;
      roundRect(x, 665, 200, 345, tigerHeight, 48); x.clip();
      x.drawImage(tiger, 665, 200, 345, tigerHeight); x.restore();
    }
    const cx = 84;
    // 상단 브랜드/키커
    x.fillStyle = '#b83516'; x.font = `38px ${serif}`;
    x.fillText('낙찰사주', cx, 130);
    x.fillStyle = '#384250'; x.font = `600 26px ${sans}`; x.textAlign = 'right';
    x.fillText('대표와 회사의 사주', W - cx, 130); x.textAlign = 'left';
    x.strokeStyle = '#7891aa'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, 165); x.lineTo(cx + 70, 165); x.stroke();
    // 타이틀
    x.fillStyle = '#103f72'; x.font = `700 44px ${sans}`;
    x.fillText(pool === 'challenge' ? '나와 사업가의 사주 비교' : '내 사주와 닮은 사업가', cx, 250);
    // 유형(대형)
    x.fillStyle = '#b83516'; x.font = `112px ${serif}`;
    x.fillText(lens.roleShort, cx, 400, 550);
    x.fillStyle = '#182333'; x.font = `500 34px ${sans}`;
    x.fillText(lens.basis.split('·').length===5 ? '다섯 역할 중 나는 무엇부터 할까요?' : '“'+lens.ask+'”', cx, 485, 910);
    // 닮은 CEO 카드
    const cardY = 540, cardH = 300;
    x.fillStyle = '#ffffff'; roundRect(x, cx, cardY, W - cx * 2, cardH, 26); x.fill();
    const face = 200, fx = cx + 40, fy = cardY + 50;
    x.save();
    x.strokeStyle = '#7891aa'; x.lineWidth = 3;
    x.beginPath(); x.arc(fx + 100, fy + 100, 99, -1.32, 4.55); x.stroke();
    x.beginPath(); x.arc(fx + 100, fy + 100, 90, 0.2, 2.9); x.stroke();
    x.restore();
    x.fillStyle = '#16294b'; x.font = 'bold 72px "Noto Serif CJK KR",serif'; x.textAlign = 'center';
    x.fillText(res.tyPills, fx + face / 2, fy + face / 2 + 26, 156);
    x.textAlign = 'left';
    const tx = fx + face + 44;
    x.fillStyle = '#b83516'; x.font = `38px ${serif}`;
    x.fillText(LV(res.level), tx, cardY + 70);
    x.fillStyle = '#182333'; x.font = `800 62px ${serif}`;
    x.fillText(res.tycoon.name, tx, cardY + 150, 587);
    x.fillStyle = '#384250'; x.font = `600 30px ${sans}`;
    x.fillText(res.tycoon.en, tx, cardY + 200, 587);
    x.fillStyle = '#773720'; x.font = `38px ${serif}`;
    x.fillText(res.tycoon.co, tx, cardY + 246, 587);
    // 겹치는 부호 칩
    let chy = cardY + cardH + 80, chx = cx;
    x.font = `700 32px ${sans}`;
    x.fillStyle = '#384250'; x.fillText(`여섯 항목 중 ${res.count}개 일치`, cx, chy); chy += 60;
    for (const m of res.rows.filter(row => row.same).map(row => row.label)) {
      const w = Math.min(W - cx * 2, x.measureText(m).width + 56);
      if (chx + w > W - cx) { chx = cx; chy += 78; }
      if (chy > H - 235) break;
      x.fillStyle = '#ffffff'; roundRect(x, chx, chy - 42, w, 60, 30); x.fill();
      x.strokeStyle = '#7891aa'; x.lineWidth = 2; roundRect(x, chx, chy - 42, w, 60, 30); x.stroke();
      x.fillStyle = '#182333'; x.fillText(m, chx + 28, chy, w - 56);
      chx += w + 18;
      if (chx > W - cx - 200) { chx = cx; chy += 78; }
    }
    // 푸터
    x.fillStyle = '#103f72'; x.font = `800 40px ${serif}`;
    x.fillText('친구는 누구와 닮았을까?', cx, H - 179);
    x.fillText('nakchalsaju.com/ceo', cx, H - 111);
    x.fillStyle = '#384250'; x.font = `500 26px ${sans}`;
    x.fillText('공개된 생년월일 기준 · 재미로 보는 사업가 비교', cx, H - 59);
    return await new Promise<Blob | null>(r => cv.toBlob(b => r(b), 'image/png', 0.95));
  }

  const [trioMsg,setTrioMsg] = useState('');
  async function saveTrio(native:boolean) {
    if(!list || list.length!==3) return;
    setTrioMsg('');
    try {
      const blob=await trioCard(list,pools[pool]);
      if(!blob) throw new Error();
      const file=new File([blob],'nakchal-top3.png',{type:'image/png'});
      const packet={files:[file]};
      if(native && navigator.canShare?.(packet)){
        await navigator.share(packet);
        gaEvent('founder_trio_share',{pool});
        return;
      }
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);a.download=file.name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),4000);
      setTrioMsg(native?'파일 공유를 지원하지 않아 저장을 요청했어요. 사진이나 다운로드에서 선택해 주세요.':'다운로드에서 카드를 확인해 주세요.');
      gaEvent('founder_trio_save',{pool});
    } catch(e) {
      if(!(e instanceof Error && e.name==='AbortError'))setTrioMsg('카드를 만들지 못했어요. 위의 링크 복사를 이용해 주세요.');
    }
  }
  const [saveMsg, setSaveMsg] = useState('');
  useEffect(()=>{setTrioMsg('');setSaveMsg('');},[data,pool,choice]);
  async function saveImage() {
    setSaveMsg('');
    try {
      const blob = await drawCard();
      if (!blob) throw new Error();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'nakchal-ceo.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setSaveMsg('다운로드에서 비교 카드를 확인해 주세요.');
      gaEvent('founder_card_save');
    } catch {
      setSaveMsg('지금은 카드를 저장할 수 없어요. 친구에게 공유하기에서 링크를 복사해 주세요.');
    }
  }

  function pickTarget(slug:string) {
    setErr('');
    setChallenge(slug);
    window.history.replaceState(window.history.state, '', '/ceo');
    result.current?.focus({ preventScroll:true });
    result.current?.scrollIntoView({ block:'start' });
  }

  function reset() {
    mode.select(); setPrefill(undefined); setManual(true); setData(null); setDigits(''); setLunar(false); setLeap(false); setChallenge(''); setErr('');
    window.history.replaceState(window.history.state,'','/ceo');
    window.scrollTo(0,0);
  }
  return <div className="app twins">
    <SiteTop />
    <main className="tw-main" ref={result} tabIndex={-1}>
      {busy ? <TigerLoader match label={`사업가 ${total}명의 사주와 비교하고 있어요`} /> :
        !res || !list ? <div className="tw-entry">
          <header>
            <MoonSky/>
            <span className="tw-tag">{invite && challenge===invite.slug ? '친구가 보낸 무료 비교 초대' : '복호랑이의 사업가 테스트'}</span>
            <h1>{challenge ? <>{directory[challenge].name}<br/>나도 닮았을까?</> : <>내 사주와 닮은<br/><em>사업가</em>는 누구?</>}</h1>
            <TigerScene mood="match" />
            {challenge ? <>
              {invite && challenge===invite.slug ?
                <p>친구의 사주는 <b>6개 중 {invite.count}개</b>가 같았어요.<br/>내 생년월일로 비교해 보세요.<br/>내 결과는 친구에게 자동으로 전송되지 않아요.</p>
                : <p>여섯 항목 중 몇 개가 같을까요?<br/>닮은 사업가 세 명도 함께 찾아드려요.</p>}
              <button type="button" className="tw-clear" onClick={() => pickTarget('')}>지정한 인물 해제</button>
            </> : <p>정주영, 샤넬, 스티브 잡스…<br/>국내외 {total}명 중 <b>나와 닮은 세 명</b>과<br/>내 사업가 유형을 무료로 봐요.</p>}
          </header>
          <form onSubmit={e => { e.preventDefault(); submitBirth(); }}>
            {mode.picker()}
            <SavedBirth skip={manual || !!digits} action="이 정보로 비교"
              onUse={p => { fillBirth(p); if(mode.requireStage()) void run({...p,ownerStage:mode.stage}); }}
              onNew={() => { setManual(true); requestAnimationFrame(() => document.getElementById('twin-birth')?.focus()); }}>
            <label htmlFor="twin-birth">생년월일</label>
            <div className="tw-toggle">{['양력','음력'].map((x,i) => <button type="button" key={x} disabled={!ready} aria-pressed={lunar === !!i} onClick={() => {setLunar(!!i); setLeap(false); setErr('');}}>{x}</button>)}</div>
            {lunar && <div className="tw-toggle">{['평달','윤달'].map((x,i) => <button type="button" key={x} aria-pressed={leap === !!i} onClick={() => {setLeap(!!i);setErr('');}}>{x}</button>)}</div>}
            <input id="twin-birth" aria-describedby={err ? "tw-error" : undefined} disabled={!ready} inputMode="numeric" autoComplete="off" placeholder="예시 19750315" value={digits} onChange={e => { setDigits(readNumericBirth(e.target.value).digits); setErr(''); }} />
            {err && <p id="tw-error" ref={failure} tabIndex={-1} className="tw-error" role="alert">{err}</p>}
            {!prefill?.other && <RememberChoice checked={remember} change={setRemember} />}
            <button data-visit-click="run_free" className="tw-primary" type="submit" disabled={!ready}>{challenge ? '선택한 사업가와 무료 비교' : '닮은 사업가 3명 무료로 보기'} →</button>
            <small>가입과 결제 없이 무료로 비교해요</small>
            </SavedBirth>
          </form>
          <FounderSearch key={challenge} directory={directory} choose={pickTarget} />
        </div> : <>
          <header className="tw-heading"><span className="tw-tag">{res.myPills} 일주 · 무료 결과</span>
            <h1>{pool === 'challenge' ? '사업가와 사주 비교' : '나와 닮은 사업가'}</h1>
          </header>
          <div className="tw-toggle" role="group" aria-label="비교할 사업가">
            {(Object.keys(pools) as Pool[]).map(k => (k !== 'challenge' || res.picks.challenge) &&
              <button key={k} aria-pressed={pool===k} onClick={() => {setChoice(0);setPool(k);}}>{pools[k]}</button>)}
          </div>
          {list.length>1 && <div className="tw-picks" role="group" aria-label="인물 선택">
            {list.map((item,i) => <button key={item.slug} aria-pressed={choice===i} onClick={() => setChoice(i)}>
              <span>{item.tycoon.co.split(' · ')[0]}</span><b>{item.name}</b><span>공통 {item.count}/6</span>
            </button>)}
          </div>}
          {invite && pool==='challenge' && invite.slug===res.slug && <div className="iv-compare" role="status">
            <b>{res.name} 사주와 겹치는 항목</b>
            <div className="iv-versus"><span>친구 {invite.count}개</span><strong>나 {res.count}개</strong></div>
            <p>{res.count===invite.count?'두 사람의 공통 항목 수가 같아요!':'두 결과는 '+Math.abs(res.count-invite.count)+'개 차이예요.'} 아래에서 내가 닮은 부분을 확인해 보세요.</p>
          </div>}
          <article key={res.slug} ref={reveal} tabIndex={-1} className="tw-reveal">
            <div className="tw-person">
              <TigerScene mood="celebrate"/>
              <div aria-live="polite" aria-atomic="true"><small>전체 {res.total}명 중 {res.tied && '공동 '}{res.rank}위 · 공통 {res.count}/6</small>
                <h2>{res.name}</h2><p>{res.tycoon.co} · {res.tyPills} 일주</p></div>
            </div>
            <p className="tw-career">{res.leadership.careers[res.slug]}</p>
            <MatchInsight pick={res}/>
            <Evidence item={res} data={res}/>
          </article>
          {pool === 'challenge' && <button className="tw-primary" onClick={showAll}>내 사주와 가장 닮은 세 명 보기 →</button>}
          <InviteShare key={res.slug + '-share'} place="founder" invite={res} other={!!res.input.other} save={res.input.other ? undefined : saveImage}/>
          <div role="status" className="tw-save-msg">{saveMsg}</div>
          {list.length===3 && !res.input.other && <details className="fl-share">
            <summary>{pool==='all'?'나와 닮은':pools[pool]} 사업가 세 명을 한 장에 공유하기</summary>
            <span>카카오톡이나 인스타그램에 올릴 4:5 카드예요. 내 이름과 생일은 들어가지 않아요.</span>
            <div><button type="button" data-visit-click="save_card" onClick={()=>saveTrio(false)}>세 명 카드 저장</button>
            <button type="button" data-visit-click="share" onClick={()=>saveTrio(true)}>이미지 공유</button></div>
            <span role="status">{trioMsg}</span>
          </details>}
          <a className="tw-read" href="#ceo-comparison" onClick={()=>gaEvent('owner_topic_start',{topic:'founder',place:'ceo_sample'})}>
            <b>‘닮은 사업가’ 한 대목 무료로 읽기 ↓</b>
            <span>{res.picks.all[0].name} 사례 포함 · 유료 8장 {won(CAT_INFO.daepyo.price)}</span>
          </a>
          <FounderLens pick={res} items={list} choose={selectFromComparison}/>
          <FounderSearch directory={directory} choose={slug => void run(res.input, slug)} result />
          {err && <p id="tw-error" ref={failure} tabIndex={-1} className="tw-error" role="alert">{err} 기존 비교 결과는 그대로예요.</p>}
          <details ref={quiz} className="tw-quiz">
            <summary><LuckyCoin /> 무료 질문으로 내 사업 감각 확인하기</summary>
            <h2>큰 주문이 들어오면<br/>어떤 일부터 하시나요?</h2>
            <div>{questions.map(([q],i) => <button key={i} aria-pressed={i===habit} onClick={() => setHabit(i)}>{q}</button>)}</div>
            {habit !== null && <div className="tw-answer" key={habit} aria-live="polite">
              <b>{habit===res.me ? `일간의 기질인 ${res.type}과 통하네요` : `일간의 ${res.type}에 다른 강점도 보이네요`}</b>
              <p>{questions[habit][1]}</p><p>{questions[habit][2]}</p>
              <small>선택에 맞춰 아래 대표 사주의 첫 질문이 바뀌어요. 사업가 순위와 가격은 그대로예요.</small>
              <button type="button" className="tw-clear" onClick={()=>{
                quiz.current?.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus();
                setHabit(null);
              }}>선택 지우기</button>
              {related && <a className="tw-related" href="#ceo-offer" onClick={() => {
                gaEvent('owner_topic_start', { topic: related[3], place: 'ceo_quiz' });
              }}><b>{related[4]}</b> 풀이 예시와 가격 보기 →<small>유료 대표 사주 · 1회 {won(CAT_INFO.daepyo.price)}</small></a>}
            </div>}
          </details>
          <CeoRoleReading intro={res.leadership.delegation} ceo={res.name}
            commonSign={res.matched.find(s => s.endsWith(' 주도')) ?? res.matched[0]} />
          <HomePurchase founderName={res.picks.all[0].name} founderSample={<FounderPreview data={res} selected={res}/>}
            key={res.input.birth} id="ceo-offer" journey={journey} boss={!!res.input.other}
            topic={purchaseTopic} focusId={purchaseFocus} preview={res.leadership.examples[purchaseFocus]}
            input={{ownerStage:res.input.ownerStage,birth:res.input.birth,time:res.input.time,city:res.input.city,cal:res.input.cal,leap:res.input.leap,
              gender:res.input.gender==='M'||res.input.gender==='F'?res.input.gender:undefined}}
            onReturn={()=>{result.current?.focus({preventScroll:true});result.current?.scrollIntoView({block:'start'});}} />
          <Link className="tw-more" href={'/ceo/' + encodeURIComponent(res.slug)}>{res.name} 사주와 이야기 →</Link>
          <button className="tw-retry" onClick={reset}>다른 생년월일로 다시 찾기</button>
        </>}
    </main>
  </div>;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
