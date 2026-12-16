import {stageQuestion} from '@/lib/owner-stage';
import type { CeoRoleIntro } from '@/lib/interpretation-copy';
import { CEO_ROLE_FOCUS, ENTRY_QUESTIONS } from '@/lib/reading-focus';
import type { BirthPass } from '@/lib/birth-pass';

export type CeoBirth = BirthPass;

export default function CeoRoleReading({ intro, ceo, commonSign }: {
  intro: CeoRoleIntro; ceo: string; commonSign?: string;
}) {
  const [first, ...others] = intro.scenes;
  return <section id="ceo-leadership" className="paid-reading-preview" aria-labelledby="ceo-leadership-title">
    <h2 id="ceo-leadership-title">{stageQuestion(intro.ownerStage,CEO_ROLE_FOCUS,ENTRY_QUESTIONS[CEO_ROLE_FOCUS].question)}</h2>
    <p className="prp-reason">{commonSign ? `${ceo}의 명식과 견주면 ‘${commonSign}’라는 공통점이 보입니다.` : `${ceo}의 명식과 견줘 봤습니다.`} 이번에는 내 사주로 일하는 방식을 읽어 볼게요.</p>
    <div className="prp-excerpt">
      <span className="prp-label">내 사주로 본 역할 · 무료</span>
      <h3>{first.label}</h3><p>{first.text}</p>
      {others.length > 0 && <details className="ceo-role-themes"><summary>함께 나타난 성향 {others.length}가지 보기</summary>
        {others.map(s => <div key={s.label}><h3>{s.label}</h3><p>{s.text}</p></div>)}
      </details>}
      <p className="prp-scope">{intro.basis}</p>
    </div>
  </section>;
}
