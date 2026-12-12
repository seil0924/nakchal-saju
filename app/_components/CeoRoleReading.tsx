'use client';
import Link from 'next/link';
import type { CeoRoleIntro } from '@/lib/interpretation-copy';
import { CEO_ROLE_FOCUS, ENTRY_QUESTIONS } from '@/lib/reading-focus';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { trackFunnel } from '@/lib/funnel-client';
import type { Journey } from '@/lib/funnel';
import { useEntryJourney } from './FunnelObserver';
import { passBirth, type BirthPass } from '@/lib/birth-pass';

export type CeoBirth = BirthPass;

export default function CeoRoleReading({ input, intro, ceo, commonSign, journey: shared }: {
  journey?: Journey | null;
  input: CeoBirth; intro: CeoRoleIntro; ceo: string; commonSign?: string;
}) {
  const local = useEntryJourney('ceo', shared === undefined ? [input.birth, input.cal, input.leap, input.time, input.city].join('|') : null);
  const journey = shared === undefined ? local : shared;
  const params = new URLSearchParams({
    cat: 'daepyo', from: 'ceo', q: CEO_ROLE_FOCUS, bp: '1',   // 생년월일·성함은 주소에 싣지 않는다(lib/birth-pass)
  });
  if (journey) params.set('j', journey.id);
  const [first, ...others] = intro.scenes;
  return <section id="ceo-leadership" className="paid-reading-preview" aria-labelledby="ceo-leadership-title">
    <h2 id="ceo-leadership-title">{ENTRY_QUESTIONS[CEO_ROLE_FOCUS].question}</h2>
    <p className="prp-reason">{commonSign ? `${ceo}의 명식과 견주면 ‘${commonSign}’라는 공통점이 보입니다.` : `${ceo}의 명식과 견줘 봤습니다.`} 이번에는 내 사주로 일하는 방식을 읽어 볼게요.</p>
    <div className="prp-excerpt">
      <span className="prp-label">내 사주로 본 역할 · 무료</span>
      <h3>{first.label}</h3><p>{first.text}</p>
      {others.length > 0 && <details className="ceo-role-themes"><summary>함께 나타난 성향 {others.length}가지 보기</summary>
        {others.map(s => <div key={s.label}><h3>{s.label}</h3><p>{s.text}</p></div>)}
      </details>}
      <p className="prp-scope">{intro.basis}</p>
    </div>
    <p className="prp-reason">대표 사주에서는 내 풀이 한 대목을 무료로 먼저 읽습니다. 일을 넘길 때 건넬 말과 내가 다시 나설 때는 {won(CAT_INFO.daepyo.price)} 상세 풀이에서 이어집니다.</p>
    <Link className="prp-open ceo-next-link" href={'/reading?' + params.toString()} onClick={() => { passBirth(input); trackFunnel(journey, 'bridge_click'); }}>내가 맡을 일 · 무료 풀이 이어 보기</Link>
  </section>;
}
