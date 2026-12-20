'use client';
import { useId, useState } from 'react';
import type { QuoteExample } from '@/lib/quote-example';
import {
  money, normalizeQuoteValue, quoteError, quoteFields, quoteInput, quotePractice, trades, type QuoteInput,
} from '@/lib/quote-practice';
import './quote-practice.css';

export default function QuotePractice({ example }: { example:QuoteExample }) {
  const id = useId();
  const [selected, select] = useState<typeof trades[number] | null>(null);
  const [edited, setEdited] = useState<QuoteInput | null>(null);
  const trade = selected ?? example;
  const input = quoteInput(trade, edited);
  const result = quotePractice(input, trade.scope);
  return <section id="quote-practice" tabIndex={-1} className="quote-practice" aria-labelledby={id}>
    <span>금전운 적용 예시 · {example.group}</span>
    <h3 id={id}>추가 작업까지 하면 시간당 얼마가 남을까요?</h3>
    <p>내 일과 가까운 가상 거래를 골라 보세요. 사주 풀이는 그대로예요.</p>
    <div className="qp-trades" role="group" aria-label="가상 거래 선택">
      <button type="button" aria-pressed={!selected} onClick={() => select(null)}>내 사주의 기본 예시</button>
      {trades.map(item => <button key={item.label} type="button" aria-pressed={item === selected}
        onClick={() => select(item)}>{item.label}</button>)}
    </div>
    <div className="qp-case">
      <p><b>가상 거래 · {trade.job}</b><br/>{trade.notes}</p>
      <p><b>추가 시간</b> · {trade.work}</p>
    </div>
    <div className="qp-head">
      <strong>{edited ? '내가 입력한 조건' : '예시 금액과 시간'}</strong>
      <button type="button" onClick={() => setEdited(null)} disabled={!edited}>예시 숫자로 초기화</button>
    </div>
    <p className="qp-hint">{edited ? '예시를 바꿔도 입력한 금액과 시간은 유지돼요.' : '아래 숫자를 내 거래에 맞게 바꿔 보세요.'} 업종과 입력값은 저장하거나 전송하지 않아요.</p>
    <div className="qp-inputs">
      {quoteFields.map(([key, label, unit], index) => {
        const error = quoteError(key,input[key]);
        const fieldId = id + '-' + key;
        const next = quoteFields[index+1];
        return <label key={key} htmlFor={fieldId}>{label}
          {unit === '원' && !error && <small aria-hidden="true">{money(Number(input[key]))}</small>}
          <span><input id={fieldId} type="text" autoComplete="off" inputMode="numeric" value={input[key]}
            aria-label={label+' ('+unit+')'} aria-invalid={!!error} aria-describedby={error ? fieldId+'-error' : undefined}
            enterKeyHint={next ? 'next' : 'done'}
            onKeyDown={e => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault();
              if (next) document.getElementById(id+'-'+next[0])?.focus();
              else e.currentTarget.blur();
            }}
            onChange={e => setEdited({ ...input, [key]:normalizeQuoteValue(e.target.value,unit) })} />
            {unit}</span>
          {error && <small className="qp-error" id={fieldId+'-error'}>{error}</small>}
        </label>;
      })}
    </div>
    {result && <div className="qp-result">
      <dl>
        <div><dt>직접비를 뺀 금액</dt><dd>{money(result.remaining)}</dd></div>
        {result.remaining > 0 && <>
          <div><dt>기본 작업만 할 때</dt><dd>시간당 {money(result.planned)}</dd></div>
          <div><dt>추가 작업 포함</dt><dd>시간당 {money(result.actual)}</dd></div>
        </>}
      </dl>
      <p role="status" aria-atomic="true">{result.additional === null
        ? result.remaining < 0 ? '직접비가 받기로 한 금액보다 커요. 추가 시간을 따지기 전에 원가부터 확인하세요.' : '직접비를 빼면 작업 시간에 돌아갈 금액이 없어요.'
        : result.additional
          ? <>시간당 금액을 유지하려면 추가비는 <b>{money(result.additional)}</b>, 견적 합계는 <b>{money(result.total)}</b>입니다.</>
          : '추가 작업 시간을 바꾸면 시간당 금액을 비교할 수 있어요.'}</p>
      <p className="qp-agreement"><strong>거래처와 합의할 때</strong>“{result.agreement}”</p>
      <p className="qp-hint">추가 직접비 없이 시간만 늘어난 경우입니다. 세금과 고정비는 반영하지 않았어요.</p>
    </div>}
    <p className="qp-next"><b>다음 견적을 쓸 때 · {example.monthStar}</b><br/>{example.nextStep}</p>
  </section>;
}
