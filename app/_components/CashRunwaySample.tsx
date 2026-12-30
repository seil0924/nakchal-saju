import {cashRunway, cashRunwayExample} from '@/lib/cash-runway';
import './cash-runway-sample.css';

const result=cashRunway(cashRunwayExample)!;
const man=(n:number)=>(n/10000).toLocaleString('ko-KR');

export default function CashRunwaySample(){
  return <figure className="cash-sample">
    <figcaption>
      <span>대표 세트 1인 · 가상 거래 예시</span>
      <b>90일 자금표</b>
    </figcaption>
    <table>
      <caption>시작 잔액 {man(Number(cashRunwayExample[0]))}만 원 <span>만 원 단위</span></caption>
      <thead><tr>
        <th scope="col">기간 말</th>
        {result.rows.map(row=><th key={row.day} scope="col">{row.day}일</th>)}
      </tr></thead>
      <tbody>
        <tr><th scope="row">예정 입금</th>
          {result.rows.map((row,i)=><td key={row.day}>{man(Number(cashRunwayExample[1+2*i]))}</td>)}
        </tr>
        <tr><th scope="row">지출</th>
          {result.rows.map((row,i)=><td key={row.day}>{man(Number(cashRunwayExample[2+2*i]))}</td>)}
        </tr>
        <tr className="cs-balance"><th scope="row">예정 잔액</th>
          {result.rows.map(row=><td key={row.day}>{man(row.planned)}</td>)}
        </tr>
        <tr className="cs-balance"><th scope="row">지연 잔액</th>
          {result.rows.map(row=><td key={row.day} className={row.late<0?'cs-short':undefined}>{man(row.late)}</td>)}
        </tr>
      </tbody>
    </table>
    <div>지출은 그대로인데 입금이 매번 30일씩 늦어지면, {result.first}일째 <b>{man(result.shortage)}만 원</b>이 모자라요.</div>
  </figure>;
}
