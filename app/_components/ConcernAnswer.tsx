import type {ConcernPreview} from '@/lib/owner-concern';
import './consult.css';

export default function ConcernAnswer({reading,sample=false}:{reading:ConcernPreview;sample?:boolean}) {
  return <div className="concern-answer">
    <div aria-live="polite" aria-atomic="true">
      <h3>{reading.question}</h3>
      {!sample && reading.bridge ? <>
        <h4 className="recall-when">{reading.bridge.when}</h4>
        <p>{reading.bridge.ask}</p>
      </> : <p>{reading.opening}</p>}
    </div>
    {!sample && reading.excerpt && <div className="personal-excerpt">
      <h4>{reading.bridge?'그때와 이번에 겹치는 기운':'내 사주에서 보이는 흐름'}</h4>
      <p>{reading.bridge?.echo??reading.lead}</p>
      <h4>{reading.bridge?.issue??'상세 풀이 첫 문단'}</h4>
      <p>{reading.bridge?.hint??reading.excerpt}</p>
    </div>}
    <details className="basic-note"><summary>타고난 기질과 올해·다음 절기 더 보기</summary>
    {reading.bridge && <p>{reading.lead}</p>}
    <p>{reading.basis}</p>
    <p>{reading.past}</p>
    <p>{reading.now}</p>
    <div className="concern-clue">
      <strong>다가오는 절기에 살필 신호</strong>
      <p>{reading.clue}</p>
      {!sample && reading.bridge && <><strong>{reading.paidTitle}</strong><p>{reading.excerpt}</p></>}
    </div>
    </details>
    <details className="basic-note"><summary>이 풀이를 계산한 기준</summary>
      <p>태어난 날의 천간을 나로 보고, 해와 달의 천간이 나와 맺는 관계를 십성으로 읽어요. 해는 입춘, 달은 절기가 드는 한국 날짜에 맞춰 구분합니다.</p>
      {reading.bridge && <p>앞서 짚은 과거 날짜는 비교할 두 달 중 먼저 오는 달과 같은 십성이 마지막으로 나타났던 기간이에요. 실제로 겪은 일과 맞는 부분만 참고하세요.</p>}
      <p>태어난 시각을 모르면 시주를 빼고 여섯 글자로 풉니다. 성별이 없으면 개인 대운도 제외해요. 계약과 수익은 상대방과 실제 조건에 따라 달라집니다.</p>
    </details>
  </div>;
}
