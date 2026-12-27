import { reviewFunnel } from '@/lib/funnel-review';
import { type aggregateFunnel, productName, PRODUCTS } from '@/lib/funnel';
import './review.css';

export const SOURCE = { home: '대표 카드', ceo: '닮은 사업가', sajang: '나의 대표 유형', direct: '직접 진입·기타', tool:'무료 도구', followup:'구매 후 이어 보기' };

export function percent(value:number|null,total:number) {
  return value===null || !total ? '—' : (100*value/total).toFixed(1)+'%';
}

export default function Review({ rows,paidReady }: { rows:ReturnType<typeof aggregateFunnel>; paidReady:boolean }) {
  return <div className="funnel-review">
    {PRODUCTS.filter(cat=>cat!=='bokchae' && rows.some(row=>row.cat===cat)).map(cat=>{
      const r=reviewFunnel(rows,cat,paidReady);
      return <section key={cat}>
        <h2>{productName(cat)}</h2>
        <p>무료 결과를 본 여정 중 구매까지 함께 확인된 비율</p>
        <strong>{percent(r.paid,r.free)}</strong>
        <dl>
          <div><dt>무료 결과</dt><dd>{r.free}건</dd></div>
          <div><dt>구매 확인창도 열림</dt><dd>{r.checkout}건</dd></div>
          <div><dt>결제도 확인됨</dt><dd>{r.paid===null?'확인 불가':r.paid+'건'}</dd></div>
        </dl>
        {!r.free && <p>무료 결과 기록이 없어 비율을 계산할 수 없습니다.</p>}
        {r.signals.length>0 && <>
          <h3>다음 단계가 덜 관측된 구간</h3>
          <p>누락 건수가 많은 순서입니다. 원인은 직접 확인해야 합니다.</p>
          {r.signals.map(t=><details key={t.source+t.from}>
            <summary>{SOURCE[t.source]} · {t.name}<b>{t.total}건 중 {t.missing}건 미관측</b></summary>
            <p>{t.tip}</p>
          </details>)}
        </>}
      </section>;
    })}
  </div>;
}
