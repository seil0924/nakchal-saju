'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ownerTopics, topicHref } from '@/lib/owner-topics';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { gaEvent } from '@/lib/ga';

// 무토 일간과 2027년 임인·계묘월을 비교한 안내용 예시.
const demo = {
  business: ['새 고객에게 일회성 시범 작업을 제안해 보세요.', '기존 고객이 매달 다시 맡기는 일만 묶어 정기 상품으로 제안해 보세요.'],
  money: ['첫 입금 전까지 자재비가 얼마나 묶일까요? 가장 부족한 날을 찾아 선금을 협의해 보세요.', '지난 세 건의 입금이 늦었다면 청구서를 늦게 보냈는지, 거래처 지급이 늦었는지 나눠 보세요.'],
  contract: ['“첫 납품을 마친 뒤 몇 개를 더 주문하실지 정할까요?”', '“검수 후 30일은 어떤 서류가 접수된 날부터 셀까요?”'],
  partner: ['새 고객을 소개한 사람의 몫이 재주문에도 적용되는지 정해 두세요.', '매달 지급하는 보수와 이익이 남았을 때 나눌 돈을 구분해 보세요.'],
} as const;

export default function OwnerTopics() {
  const [selected, setSelected] = useState(0);
  const [key, title, question, body] = ownerTopics[selected];
  return <section className="product-section owner-topics" id="owner-topics" aria-labelledby="topics-heading">
    <h2 id="topics-heading">지금 가장 신경 쓰이는 일은요?</h2>
    <div className="topic-choices" role="group" aria-label="먼저 읽을 주제">
      {ownerTopics.map(([topic, label], i) => <button type="button" key={topic} aria-pressed={selected === i}
        onClick={() => setSelected(i)}>{label}</button>)}
    </div>
    <div className="topic-example" aria-live="polite" aria-atomic="true">
      <strong>{question}</strong>
      <p>{body}</p>
    </div>
    <details className="topic-demo">
      <summary>열두 달 사업 수첩 예시</summary>
      <p>일간이 무토인 가상의 대표를 예로 들었어요. 위에서 주제를 바꾸면 두 달의 조언도 달라져요.</p>
      <div aria-live="polite" aria-atomic="true">
        {['입춘 · 새 거래 (편재)', '경칩 · 정기 수입 (정재)'].map((month,i)=>
          <article key={month}>
            <span>2027년 {i+2}월 {title}</span>
            <h3>{month}</h3>
            <p>{demo[key][i]}</p>
          </article>)}
      </div>
      <p>실제 수첩에서는 절기 시작일을 기준으로 열두 달 중 두 달을 골라 비교할 수 있어요.</p>
    </details>
    <div className="product-actions"><Link className="product-primary" href={topicHref(key)} onClick={() => gaEvent('owner_topic_start', { topic: key, place: 'product' })}>
      내 {title} 한 대목 미리보기 →
    </Link></div>
    <p className="product-caption">위 질문은 예시입니다. 내 사주로 풀어본 뒤, 원하면 네 가지 상세 풀이와 열두 달 사업 수첩을 한 번에 {won(CAT_INFO.daepyo.price)}에 열 수 있어요.</p>
  </section>;
}
