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
    <h4>지나온 때와 견주어 보면</h4>
    <p>{reading.past}</p>
    <p>{reading.now}</p>
    <div className="concern-clue">
      <strong>다가오는 절기에 살필 신호</strong>
      <p>{reading.clue}</p>
    </div>
  </div>;
}
