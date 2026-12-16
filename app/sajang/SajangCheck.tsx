'use client';
import {useOwnerStage} from '@/app/_components/OwnerStagePicker';
import {stageNames,stageQuestion} from '@/lib/owner-stage';
import SavedBirth, { useSolarBirth } from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
// 생년월일 한 줄 → 대표가 될 바탕(신호 다섯) + 어떤 대표가 맞는지(다섯 갈래). 가입·결제 없이 브라우저에서 바로 낸다.
import { useEntryJourney } from '@/app/_components/FunnelObserver';
import { trackFunnel } from '@/lib/funnel-client';
import { ENTRY_QUESTIONS } from '@/lib/reading-focus';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { chartFromInput } from '@/lib/preview';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { birthDateError, validBirthTime } from '@/lib/reading-input';
import { judgeSajang } from '@/lib/sajang';
import { passBirth } from '@/lib/birth-pass';

const DAY_SLUG = ['갑목', '을목', '병화', '정화', '무토', '기토', '경금', '신금', '임수', '계수'];


export default function SajangCheck() {
  const mode=useOwnerStage();
  const { date, selected, choose, change } = useSolarBirth();
  const [time, setTime] = useState('');
  const [noTime, setNoTime] = useState(true);

  const effectiveTime = !noTime && validBirthTime(time) ? time : null;
  const chart = useMemo(() => {
    if (birthDateError(date)) return null;
    return chartFromInput(date, effectiveTime, 'solar', false, selected?.city);
  }, [date, effectiveTime, selected?.city]);
  const transfer = { ...(selected || { birth: date, cal: 'solar' as const, leap: false }), time: effectiveTime || undefined, ownerStage:mode.stage };
  const r = useMemo(() => (chart && mode.stage ? judgeSajang(chart) : null), [chart,mode.stage]);
  const focusId = r ? ({bi:'card-partner',sik:'card-business',jae:'card-money',gwan:'card-contract',in:'card-business'} as const)[r.type.group] : 'card-business';
  const journey = useEntryJourney('sajang', r ? date + '|' + effectiveTime : null,mode.stage);
  const readingHref = '/reading?' + new URLSearchParams({ cat: 'daepyo', from: 'sajang', q: focusId, ...(journey ? { j: journey.id } : {}), bp: '1' }).toString();   // 생년월일·시각은 주소에 싣지 않는다(lib/birth-pass)

  return (
    <section className="sj-wrap">
      {mode.picker()}
      <SavedBirth solarOnly skip={!!date} onUse={p => { choose(p); setTime(p.time || ''); setNoTime(!p.time); }} />
      <div className="sj-form" onBlur={() => { if (r && !selected) rememberBirth(transfer, true); }}>
        <label className="sj-fl" htmlFor="sj-date"><span>생년월일 (양력) · 이 브라우저에 저장</span>
          <input id="sj-date" type="date" value={date} min="1900-01-01" max="2100-12-31" onChange={e => change(e.target.value)} />
        </label>
        <div className="sj-fl"><span>태어난 시각</span>
          <div className="sj-trow">
            <button type="button" className={'sj-tb' + (noTime ? ' on' : '')} onClick={() => setNoTime(true)}>모릅니다</button>
            <button type="button" className={'sj-tb' + (!noTime ? ' on' : '')} onClick={() => setNoTime(false)}>압니다</button>
            {!noTime && <input id="sj-time" type="time" value={time} onChange={e => setTime(e.target.value)} aria-label="태어난 시각" />}
          </div>
        </div>
      </div>

      {!r && <p className="sj-wait">{mode.stage?'날짜를 고르면 바로 아래에 나옵니다.':'먼저 위에서 사업 상황을 선택해 주세요.'}</p>}

      {r && (
        <div className="sj-out">
          <div className="sj-q">{mode.stage && stageNames[mode.stage]} · 사업을 이끄는 힘</div>
          <h2 className="sj-verdict">{r.verdict}</h2>
          <p className="sj-count">신호 5개 중 <b>{r.passed}개</b>가 섰습니다</p>
          <p className="sj-body">{mode.stage==='starting'?'첫 고객을 만난다고 가정해 보세요. 아래 강점 중 하나를 직접 보여 줄 수 있는 작은 일부터 시험해 보세요.':r.verdictBody}</p>
          <ul className="sj-sig">
            {r.signals.map(s => (
              <li key={s.key} className={s.ok ? 'ok' : 'no'}><b>{s.title}</b>{s.line}</li>
            ))}
          </ul>

          <div className="sj-q second">나의 대표 유형</div>
          <h2 className="sj-type">{r.type.name}</h2>
          <p className="sj-body">{r.type.one}</p>
          <div className="sj-cols">
            <div><h3>이런 점이 강합니다</h3><ul>{r.type.strong.map(t => <li key={t}>{t}</li>)}</ul></div>
            <div><h3>이것만 챙기세요</h3><ul>{r.type.watch.map(t => <li key={t}>{t}</li>)}</ul></div>
          </div>
          <p className="sj-fit"><b>잘 맞는 판</b>{r.type.fit}</p>
          {r.second && <p className="sj-second">두 번째로 많은 기운은 <b>{r.second.name}</b> 쪽입니다. {r.second.one}</p>}

          {!effectiveTime && <p className="sj-hint">태어난 시각을 빼고 여섯 글자만 봤습니다. 시각을 넣으면 두 글자가 더 붙어 결과가 달라질 수 있습니다.</p>}

          <section className="sj-followup" aria-labelledby="sj-followup-title">
            <p className="sj-eye">내 유형에서 이어지는 질문</p>
            <h2 id="sj-followup-title">{stageQuestion(mode.stage,focusId,ENTRY_QUESTIONS[focusId].question)}</h2>
            <p><b>{r.type.name}</b>의 강점과 주의점을 살펴봤습니다. 같은 성향도 맡은 일과 상황에 따라 다르게 나타날 수 있습니다.</p>
            {r.second && <p className="sj-hint">함께 나타난 ‘{r.second.name}’ 성향도 한쪽으로 단정하지 않고 살펴보세요.</p>}
            <div className="sj-followup-details">
              <h3>대표 사주에서 더 살펴볼 내용</h3>
              <ul>
                <li>내 강점을 살리는 조건과 부담이 되는 상황</li>
                <li>함께 일할 때 역할과 책임을 나누는 방법</li>
                <li>서로 다른 성향을 이해하고 적용하는 방법</li>
              </ul>
            </div>
            <Link className="sj-cta" href={readingHref} onClick={() => { passBirth(transfer); trackFunnel(journey, 'bridge_click'); }}>
              내 강점과 주의점 미리보기 →
              <small>기본 성향과 한 대목까지 결제 없이 확인</small>
            </Link>
            <p className="sj-followup-note">선택 구매 · 대표 사주 상세 리포트 {won(CAT_INFO.daepyo.price)} · 1회 결제</p>
            <p className="sj-followup-note">생년월일{effectiveTime ? '과 태어난 시간' : ''}이 이어집니다. 다음 화면에서 성함을 입력하고 정보를 확인해주세요.</p>
          </section>
          <div className="sj-next">
            <Link className="sj-link" href="/ceo">나와 명식이 닮은 세계적 CEO 찾기</Link>
            <Link className="sj-link" href={`/saju/${encodeURIComponent(DAY_SLUG[chart!.dGan] + '-일간')}`}>내 일간 {r.dayKo}{['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'][chart!.dGan]} 이야기 읽기</Link>
          </div>
        </div>
      )}
    </section>
  );
}
