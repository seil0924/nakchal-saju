'use client';
import { useId, useState } from 'react';
import type { QuoteExample } from '@/lib/quote-example';
import { compareQuote } from '@/lib/quote-math';
import './quote-practice.css';

const fields = [
  ['fee','받기로 한 금액','원'], ['cost','재료·외주 등 직접비','원'],
  ['hours','기본 작업 시간','시간'], ['extra','추가 작업 시간','시간'],
] as const;
const money = (n:number) => n.toLocaleString('ko-KR') + '원';

export default function QuotePractice({ example }: { example:QuoteExample }) {
  const id = useId();
  const preset = { fee:String(example.fee), cost:String(example.cost), hours:String(example.hours), extra:String(example.extra) };
  const [input, setInput] = useState(preset);
  const custom = fields.some(([key]) => input[key] !== preset[key]);
  const invalid = fields.find(([key, , unit]) => {
    const value = input[key];
    return !/^\d+$/.test(value) || value.length > (unit === '원' ? 11 : 4) || (key === 'hours' && !Number(value));
  });
  const result = invalid ? null : compareQuote({ fee:Number(input.fee), cost:Number(input.cost), hours:Number(input.hours), extra:Number(input.extra) });
  return <section id="quote-practice" tabIndex={-1} className="quote-practice" aria-labelledby={id}>
    <span>금전운 적용 예시 · {example.group}</span>
    <h3 id={id}>추가 작업까지 하면 시간당 얼마가 남을까요?</h3>
    <p><b>가상 거래 · {example.job}</b><br/>{example.notes}</p>
    <p>추가 시간 예시 · {example.work}</p>
    <div className="qp-head"><strong>{custom ? '내가 입력한 조건' : '예시 금액과 시간'}</strong>
      <button type="button" onClick={() => setInput(preset)} disabled={!custom}>예시로 초기화</button>
    </div>
    <div className="qp-inputs">
      {fields.map(([key, label, unit]) => <label key={key}>{label}
        {unit === '원' && /^\d{4,11}$/.test(input[key]) && <small>{money(Number(input[key]))}</small>}
        <span><input type="text" autoComplete="off" inputMode="numeric" value={input[key]} aria-invalid={invalid?.[0]===key}
          aria-describedby={invalid?.[0] === key ? id+'-error' : undefined}
          onChange={e => setInput({ ...input, [key]:e.target.value.normalize('NFKC').replace(/[,\s]/g,'') })} />
          {unit}</span>
      </label>)}
    </div>
    <div aria-live="polite" aria-atomic="true" className="qp-result">
      {invalid && <p id={id+'-error'}>{invalid[1]} 항목에 {invalid[2] === '원' ? '11자리 이내의 원 단위 금액을' : invalid[0] === 'hours' ? '1~9,999 사이의 정수를' : '0~9,999 사이의 정수를'} 입력해 주세요.</p>}
      {result && <>
        <dl><div><dt>직접비를 뺀 금액</dt><dd>{money(result.remaining)}</dd></div>
          <div><dt>기본 작업만 할 때</dt><dd>시간당 {money(result.planned)}</dd></div>
          <div><dt>추가 작업 포함</dt><dd>시간당 {money(result.actual)}</dd></div>
        </dl>
        <p>{result.additional === null ? (result.remaining < 0 ? '직접비가 받기로 한 금액보다 커요. 추가 시간을 따지기 전에 원가부터 확인하세요.' : '직접비를 빼면 작업 시간에 돌아갈 금액이 없어요.')
          : result.additional ? <>처음 시간당 금액을 유지하려면 <b>{money(result.additional)}</b>을 추가해 보세요. 견적 합계는 <b>{money(Number(input.fee) + result.additional)}</b>입니다. 추가 직접비가 없을 때의 계산입니다.</> : '추가 작업 시간을 바꾸면 시간당 금액을 비교할 수 있어요.'}</p>
      </>}
    </div>
    <p><b>다음 견적을 쓸 때 · {example.monthStar}</b><br/>{example.nextStep}</p>
    <small>계약금액에서 직접비를 뺀 뒤 시간으로 나눈 값입니다. 세금·고정비를 반영한 순이익은 아니에요. 입력한 숫자는 이 화면에서만 계산하며 저장하지 않습니다.</small>
  </section>;
}
