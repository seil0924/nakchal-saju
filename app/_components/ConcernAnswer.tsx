import type {ConcernPreview} from '@/lib/owner-concern';
import './consult.css';

export default function ConcernAnswer({reading,sample=false}:{reading:ConcernPreview;sample?:boolean}) {
  return <div className="concern-answer">
    <div aria-live="polite" aria-atomic="true">
      <h3>{reading.question}</h3>
      <p>{reading.opening}</p>
    </div>
    {!sample && reading.excerpt && <div className="personal-excerpt">
      <h4>내 사주에서 보이는 흐름</h4>
      <p>{reading.lead}</p>
      <h4>{reading.id==='contracts'?'다음 절기 계약운 첫 문단':'상세 풀이 첫 문단'} · 무료</h4>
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
    <details className="basic-note"><summary>이 풀이를 계산한 기준</summary>
      <p>태어난 날의 천간을 나로 보고, 해와 달의 천간이 나와 맺는 관계를 십성으로 읽어요. 해는 입춘, 달은 절기가 드는 한국 날짜에 맞춰 구분합니다.</p>
      <p>태어난 시각을 모르면 시주를 빼고 여섯 글자로 풉니다. 성별이 없으면 개인 대운도 제외해요. 계약과 수익은 상대방과 실제 조건에 따라 달라집니다.</p>
    </details>
  </div>;
}
