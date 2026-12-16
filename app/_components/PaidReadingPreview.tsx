'use client';
import FunnelObserver from './FunnelObserver';
import type { Journey } from '@/lib/funnel';
import { useId } from 'react';
import {ownerContents} from '@/lib/owner-topics';
import type { PaidPreview } from '@/lib/paid-preview';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { purchaseGuide } from '@/lib/purchase-guide';
import { won } from '@/lib/constants';
import './purchase-guide.css';

export default function PaidReadingPreview({ preview, question, cat, chapters=[], onOpen, busy=false, journey, admin, excerptShown=false, hasFree=true }: {
  journey?: Journey | null; admin?: boolean; excerptShown?: boolean; hasFree?: boolean;
  question?:string; preview?: PaidPreview | null; cat?: CatKey; chapters?:string[]; onOpen:()=>void; busy?:boolean;
}) {
  const id=useId();
  const key=cat ?? preview?.cat;
  if(!key) return null;
  const contents=key==='daepyo'?ownerContents:chapters;
  const product=CAT_INFO[key], guide=purchaseGuide[key], price=won(product.price);
  return <FunnelObserver journey={journey} event="preview_view" admin={admin}>
    <section id="paid-reading-preview" className="unlock-guide no-print" aria-labelledby={id}>
      {preview?.advice && (!excerptShown || preview.fortune || preview.excerpt !== preview.advice.first) && <div className="unlock-advice">
        <b>내 사주에 맞는 제안 · 무료 미리보기</b>
        <p>{preview.advice.first}</p>
      </div>}
      {hasFree && <div className="free-stop"><b>여기까지 무료</b><span>기본 풀이는 결제 없이 다시 볼 수 있어요.</span></div>}
      <div className="unlock-box">
        <div className="unlock-heading chapter-locked">
          <div><small>유료 상세 풀이 · 선택 구매</small><h2 id={id}>{product.name}</h2></div>
          <div><strong>{price}</strong><small>1회 결제</small></div>
        </div>
        <h3>{preview?.advice?.question || question || preview?.question || guide.question}</h3>
        {preview && key==='daepyo' && <ul className="unlock-points">{preview.next.slice(0,2).map(x=><li key={x}>{x}</li>)}</ul>}
        <p>{guide.benefit}</p>
        {preview && !excerptShown && preview.excerpt !== preview.advice?.first && <blockquote><b>무료로 한 대목 읽기</b>{preview.excerpt}</blockquote>}
        <details>
          <summary>{preview && excerptShown ? '내 풀이 예시와 추가 내용 보기' : '결제 전에 미리 보기'}</summary>
          {preview && excerptShown && preview.excerpt !== preview.advice?.first && <blockquote><b>{preview.excerptTitle}</b>{preview.excerpt}</blockquote>}
          <p><b>활용 예시</b> {guide.sample}</p>
          {preview && <p>{preview.reason}</p>}
        </details>
        {!!contents.length && <details>
          <summary>포함된 상세 풀이 {contents.length}장 보기</summary>
          <ol>{contents.map((t,i)=><li key={i}>{t}</li>)}</ol>
        </details>}
        {guide.limit && <p className="unlock-limit">{guide.limit}</p>}
        <div className="unlock-how">
          <b>어떻게 열리나요?</b>
          <p>카드 승인 즉시 상세 풀이가 열려요. 나중에는 <a href="/vault">내 사주 보관함</a>에서 다시 읽으세요.</p>
        </div>
        <button type="button" className="prp-open rd-purchase-action" onClick={onOpen} disabled={busy}>{price} 결제 전 확인하기 →</button>
        <small className="unlock-note">다음 화면에서 확인 후 결제해요. 자동 갱신은 없어요.</small>
        <a className="unlock-return" href="/find">결제한 사주 다시 찾기</a>
      </div>
      {hasFree && <button type="button" className="simple-return" onClick={()=>{
        const top=document.querySelector<HTMLElement>('#owner-answer,.rhero');
        if(top){top.tabIndex=-1;top.focus({preventScroll:true});top.scrollIntoView({block:'start'});}
        else window.scrollTo(0,0);
      }}>무료 결과 계속 보기 ↑</button>}
    </section>
  </FunnelObserver>;
}
