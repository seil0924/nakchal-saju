import {BIZ, reviewProducts, reviewQuestions} from '@/lib/reviews';
import {listings} from '@/lib/offer-menu';
import styles from './ReviewQuestions.module.css';

/** 공개 폼에서는 목록에서 고르고, 책 안에서는 지금 읽은 상품만 공개할 수 있다. */
export default function ReviewQuestions({book,onProductChange,children}:{book?:string;onProductChange?:(selected:boolean)=>void;children?:React.ReactNode}) {
  const products=reviewProducts.filter(key=>!book||listings[key].name===book);
  return <div className={styles.fields}>
    <label>어떤 상품을 이용하셨나요? (선택)
      <select name="checkPurchase" defaultValue="" onChange={onProductChange ? e=>onProductChange(e.currentTarget.value.startsWith('publish:')) : undefined}>
        <option value="">일반 이용 후기</option>
        <option value="yes">구매 확인만 표시</option>
        {products.map(key=><option key={key} value={'publish:'+key}>{listings[key].name} · 상품명 공개</option>)}
      </select>
    </label>
    {products.length>0 && <p>‘상품명 공개’를 고르면 확인한 구매 상품이 후기에 표시돼요. ‘구매 확인만 표시’를 고르면 상품명은 공개하지 않아요.</p>}
    {children}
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
