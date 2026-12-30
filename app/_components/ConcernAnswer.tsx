import {concernBasis,type ConcernPreview} from '@/lib/owner-concern';
import './consult.css';
import styles from './ConcernAnswer.module.css';

// 연도·절입일은 원문을 그대로 강조한다. 특히 계약운의 다음 절기와 서명·수금 월은 다를 수 있다.
const datePattern=/(\d{4}년(?: \d{1,2}월 \d{1,2}일)?)/g;
function Dated({text}:{text:string}){
  return <p>{text.split(datePattern).map((part,i)=>i%2?<strong key={i}>{part}</strong>:part)}</p>;
}

export default function ConcernAnswer({reading,sample=false,onTraitOpen}:{
  reading:ConcernPreview;sample?:boolean;onTraitOpen?:()=>void;
}) {
  const {personal,bridge}=reading;
  return <div className={'concern-answer '+styles.reading} key={reading.id}>
    <div aria-live="polite" aria-atomic="true" className={styles.intro}>
      <h3>{personal?.question??reading.question}</h3>
      {personal ? <>
        <p>{personal.trait}</p>
        <p className={styles.habit}>{personal.habit}</p>
      </> : <p>{reading.opening}</p>}
    </div>
    <details className="basic-note" data-trait-details onToggle={event=>{
      if(event.currentTarget.open)onTraitOpen?.();
    }}>
      <summary>내 기질과 풀이 근거 더 보기</summary>
      <p>태어난 날의 두 글자를 일주라고 해요. 위 글자(일간)를 나로 보고 다른 글자와의 관계를 십성으로 읽어요. 태어난 달의 아래 글자(월지)에서는 일하는 방식, 날의 아래 글자(일지)에서는 마음에 남는 기준을 살펴봅니다.</p>
      <p>{concernBasis(reading)}</p>
      {personal && <p>{personal.basis}</p>}
      <p>한 해는 입춘부터, 달은 계절을 나누는 절기가 드는 한국 날짜부터 봅니다. 성별이 없으면 개인 대운은 계산하지 않아요.</p>
    </details>
    <section className={styles.flow} aria-label="내 사주에서 읽는 시기별 흐름">
      <div>
        <h4>{bridge?.when??'지난해'} <span>돌아보기</span></h4>
        <Dated text={bridge?.ask??reading.past}/>
        {bridge?.sharedBasis && <small className={styles.common}>{bridge.sharedBasis}</small>}
      </div>
      <div>
        <h4>지금의 흐름</h4>
        <Dated text={reading.now}/>
        {personal?.cycle && <p>{personal.cycle}</p>}
      </div>
      <div>
        <h4>앞으로 눈여겨볼 시기</h4>
        <Dated text={reading.clue}/>
      </div>
    </section>
    <details className="basic-note">
      <summary>지난해와 올해의 흐름 비교하기</summary>
      {bridge && <Dated text={reading.past}/>}
      <Dated text={reading.lead}/>
      {bridge && <>
        <Dated text={bridge.echo}/>
        <p>앞에서 돌아본 기간은 앞으로 비교할 두 달 중 먼저 오는 달과 같은 십성이 마지막으로 나타난 때예요. 실제로 겪은 일과 맞는 부분만 참고하세요.</p>
      </>}
    </details>
    {personal && <section className={styles.work}>
      <h4>사업에서 확인할 한 가지</h4>
      <p>{personal.action}</p>
      {reading.id==='relief' && <p>{reading.opening}</p>}
    </section>}
    {!sample && reading.excerpt && <div className="personal-excerpt">
      {bridge?.sharedBasis && <small className={styles.commonTitle}>비용 습관과 돈의 흐름에 따른 공통 해석</small>}
      <h4>{bridge?.issue??reading.paidTitle}</h4>
      <p>{bridge?.hint??reading.excerpt}</p>
      {bridge && <details className="basic-note">
        <summary>내 상세 풀이 첫 문단 읽기 · 무료</summary>
        <h4>{reading.paidTitle}</h4>
        <p>{reading.excerpt}</p>
      </details>}
    </div>}
    <p className={styles.note}>전통 명리로 살펴본 참고 풀이입니다. 실제 계약과 수익은 거래 조건에 따라 달라집니다.</p>
  </div>;
}
