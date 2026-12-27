import type {ConcernPreview} from '@/lib/owner-concern';
import './consult.css';

export default function ConcernAnswer({reading,sample=false}:{reading:ConcernPreview;sample?:boolean}) {
  return <div className="concern-answer">
    <div aria-live="polite" aria-atomic="true">
      <h3>{reading.question}</h3>
      <p>{reading.opening}</p>
    </div>
    {!sample && reading.excerpt && <div className="personal-excerpt">
      <h4>내 사주로 본 첫 답변 · 무료</h4>
      <p>{reading.excerpt}</p>
    </div>}
    <details className="basic-note"><summary>타고난 기질과 올해·다음 절기 비교</summary>
    <p>{reading.basis}</p>
    <p>{reading.past}</p>
    <p>{reading.now}</p>
    <div className="concern-clue">
      <strong>다가오는 절기에 살필 신호</strong>
      <p>{reading.clue}</p>
    </div>
    </details>
  </div>;
}
