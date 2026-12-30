'use client';
import {sget,sset,scopedKey} from './scope';
import {listings} from './offer-menu';
import {reviewProducts,type ReviewProduct} from './reviews';
import {readPosition} from './book-position';

// 계정마다 분리된 이 기기에 읽음·접수 여부만 둔다. 후기 원문이나 구매자 정보는 저장하지 않는다.
const memory=new Set<string>();
const bookKey=(id:string)=>'nk_review_'+id;
const productKey=(product:ReviewProduct)=>'nk_reviewed_'+product;
const done=(key:string)=>memory.has(scopedKey(key)) || sget(key)==='done';
export const reviewProduct=(title:string)=>reviewProducts.find(key=>listings[key].name===title);

export function finishedReview(id:string,title:string,others:readonly ReviewProduct[]=[]) {
  const product=reviewProduct(title);
  return done(bookKey(id)) || !!(product && (done(productKey(product)) || others.includes(product)));
}
export function rememberReview(id:string,title:string) {
  const product=reviewProduct(title);
  for(const key of [bookKey(id),...(product?[productKey(product)]:[])]) {
    memory.add(scopedKey(key));
    sset(key,'done');
  }
}

export function enoughReading(id:string) {
  const state=sget(bookKey(id));
  if(state)return state==='read';
  // 이전 버전으로 읽던 책도 인정한다. 저장·부록 바로가기만 한 기록은 제외한다.
  const pos=readPosition(id);
  return !!pos && pos.page>=3 && pos.page>=pos.total/2 && pos.page<pos.total;
}

export function readingProgress(id:string,onReady:()=>void) {
  const pages=new Set<number>();
  let timer:ReturnType<typeof setTimeout>;
  let ready=enoughReading(id);
  const clear=()=>clearTimeout(timer);
  function finish() {
    clear();
    if(ready || done(bookKey(id)))return;
    ready=true;
    sset(bookKey(id),'read');
    onReady();
  }
  function visit(page:number,isBody:boolean) {
    clear();
    if(ready || !isBody || document.hidden)return;
    pages.add(page);
    if(pages.size>=2)finish();
    else timer=setTimeout(finish,15000);
  }
  return {visit,clear};
}
