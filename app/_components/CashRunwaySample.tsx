import {cashRunway, cashRunwayExample} from '@/lib/cash-runway';
import './cash-runway-sample.css';

const result=cashRunway(cashRunwayExample)!;
const man=(n:number)=>(n/10000).toLocaleString('ko-KR');

export function CashRunwayBrief(){
  const first=result.rows[0];
  return <p><b>90일 자금표 · 가상 거래 예시</b><br/>
    시작 잔액이 {man(Number(cashRunwayExample[0]))}만 원이면 {first.day}일째 예정 잔액은 {man(first.planned)}만 원이에요.
    입금이 한 달 늦어지면 같은 날 <b>{man(-first.late)}만 원이 부족해요.</b>
  </p>;
}

export default function CashRunwaySample({ownerIntro=false}:{ownerIntro?:boolean}={}){
  return <figure className="cash-sample">
    <figcaption>
      <span>대표 세트 1인 · 가상 거래 예시</span>
      <b>90일 자금표</b>
      <span className="cash-question">{ownerIntro
        ?'매출은 있는데 통장에 돈이 남지 않는 이유, 앞으로 90일의 입금과 지출을 함께 점검해 보세요.'
        :'거래처 입금이 한 달 늦어지면 우리 회사에는 얼마가 부족할까요?'}</span>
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
