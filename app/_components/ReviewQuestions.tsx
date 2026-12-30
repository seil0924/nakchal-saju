'use client';
import {useState} from 'react';
import {BIZ, DIFFERENCE_MIN, DIFFERENCE_MAX, publicChapter, reviewProducts, reviewQuestions} from '@/lib/reviews';
import {listings} from '@/lib/offer-menu';
import styles from './ReviewQuestions.module.css';

/** 공개 폼에서는 목록에서 고르고, 책 안에서는 지금 읽은 상품만 공개할 수 있다. */
export default function ReviewQuestions({book,chapters=[]}:{book?:string;chapters?:string[]}) {
  const products=reviewProducts.filter(key=>!book||listings[key].name===book);
  const [product,setProduct]=useState<string>();
  const [share,setShare]=useState<'case'|'answers'>();
  const [hasAnswers,setHasAnswers]=useState(false);
  return <div className={styles.fields}>
    <label>어떤 상품을 이용하셨나요? (선택)
      <select name="checkPurchase" defaultValue="" onChange={e=>{
        const key=products.find(k=>'publish:'+k===e.currentTarget.value);
        setProduct(key?listings[key].name:undefined);
        setShare(undefined);
      }}>
        <option value="">일반 이용 후기</option>
        <option value="yes">구매 확인만 표시</option>
        {products.map(key=><option key={key} value={'publish:'+key}>{listings[key].name} · 상품명 공개</option>)}
      </select>
    </label>
    {products.length>0 && <p>‘상품명 공개’를 고르면 확인한 구매 상품이 후기에 표시돼요. ‘구매 확인만 표시’를 고르면 상품명은 공개하지 않아요.</p>}
    {product && chapters.some(Boolean) && share!=='answers' && <>
      <label className={styles.consent}>
        <input type="checkbox" name="publishCase" value="yes" checked={share==='case'} onChange={e=>setShare(e.target.checked?'case':undefined)}/>
        <span>{product} 상품 소개와 구매 안내에 별명, 별점, 직접 읽은 장과 무료 풀이와의 차이를 공개하는 데 동의합니다. (선택)</span>
      </label>
      {share==='case' && <>
        <label>직접 읽어 본 장을 골라 주세요.
          <select required name="readChapter" defaultValue="">
            <option value="">읽은 장 선택</option>
            {chapters.map((title,i)=>title && <option key={i} value={publicChapter(i,title)}>{i+1}장 · {title}</option>)}
          </select>
        </label>
        <p>장 번호와 공통 목차명만 공개해요. 개인별 제목은 공개하지 않아요.</p>
        <label>그 장에서 무료 풀이와 달랐던 점은 무엇인가요?
          <textarea name="freeDifference" rows={3} minLength={DIFFERENCE_MIN} maxLength={DIFFERENCE_MAX} required placeholder="아쉬운 점도 좋아요. 이름, 생년월일과 연락처는 빼 주세요."/>
        </label>
        <p>{DIFFERENCE_MIN}~{DIFFERENCE_MAX}자로 적어 주세요. 두 답변은 공개 후기에도 함께 실려요.</p>
      </>}
    </>}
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
        <select name={name} defaultValue="" onChange={e=>{
          const form=e.currentTarget.form;
          const answered=reviewQuestions.some(q=>!!(form?.elements.namedItem(q.name) as HTMLSelectElement)?.value);
          setHasAnswers(answered);
          if(!answered && share==='answers')setShare(undefined);
        }}>
          <option value="">고르지 않음</option>
          {choices.map(value=><option key={value}>{value}</option>)}
        </select>
      </label>)}
      {product && hasAnswers && share!=='case' && <label className={styles.consent}>
        <input type="checkbox" name="publishAnswers" value="yes" checked={share==='answers'} onChange={e=>setShare(e.target.checked?'answers':undefined)}/>
        <span>{product} 상품 소개와 구매 버튼 옆에 별명, 별점과 위 다섯 질문에서 고른 답변을 공개하는 데 동의합니다. 업종과 후기 본문은 이 위치에 표시하지 않아요. (선택)</span>
      </label>}
    </details>
  </div>;
}
