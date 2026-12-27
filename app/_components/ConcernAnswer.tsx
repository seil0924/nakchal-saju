import type {ConcernPreview} from '@/lib/owner-concern';
import './consult.css';

export default function ConcernAnswer({reading}:{reading:ConcernPreview}) {
  return <div className="concern-answer">
    <div aria-live="polite" aria-atomic="true">
      <h3>{reading.question}</h3>
      <p>{reading.opening}</p>
    </div>
    <h4>타고난 기질이 드러날 때</h4>
    <p>{reading.basis}</p>
    <details className="basic-note"><summary>지난해와 올해, 다음 절기 비교</summary>
    <p>{reading.past}</p>
    <p>{reading.now}</p>
    <div className="concern-clue">
      <strong>다가오는 절기에 살필 신호</strong>
      <p>{reading.clue}</p>
    </div>
    </details>
  </div>;
}
