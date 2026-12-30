import {BIZ, reviewProducts, reviewQuestions} from '@/lib/reviews';
import {listings} from '@/lib/offer-menu';
import styles from './ReviewQuestions.module.css';

/** 공개 폼에서는 목록에서 고르고, 책 안에서는 지금 읽은 상품만 공개할 수 있다. */
export default function ReviewQuestions({book}:{book?:string}) {
  const products=reviewProducts.filter(key=>!book||listings[key].name===book);
  return <div className={styles.fields}>
    <label>어떤 상품을 이용하셨나요? (선택)
      <select name="checkPurchase" defaultValue="">
        <option value="">일반 이용 후기</option>
        <option value="yes">구매 확인만 표시</option>
        {products.map(key=><option key={key} value={'publish:'+key}>{listings[key].name} · 게시 동의</option>)}
      </select>
    </label>
    {products.length>0 && <p>‘게시 동의’를 고르면 결제를 확인한 뒤 상품명과 후기를 해당 상품 구매 안내에도 공개해요. ‘구매 확인만 표시’를 고르면 상품명은 공개하지 않아요.</p>}
    <details>
      <summary>업종과 이용 경험도 들려주세요 (선택)</summary>
      <p>답한 항목만 후기 끝에 함께 공개해요.</p>
      <label>어떤 업종의 사업을 하고 계시나요?
        <select name="biz" defaultValue="">
          <option value="">고르지 않음</option>
          {BIZ.map(b=><option key={b}>{b}</option>)}
        </select>
      </label>
      {reviewQuestions.map(({name,label,choices})=><label key={name}>{label}
        <select name={name} defaultValue="">
          <option value="">고르지 않음</option>
          {choices.map(value=><option key={value}>{value}</option>)}
        </select>
      </label>)}
    </details>
  </div>;
}
