'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ownerTopics, topicHref } from '@/lib/owner-topics';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { gaEvent } from '@/lib/ga';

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
    <div className="product-actions"><Link className="product-primary" href={topicHref(key)} onClick={() => gaEvent('owner_topic_start', { topic: key, place: 'product' })}>
      내 {title} 한 대목 무료로 읽기 →
    </Link></div>
    <p className="product-caption">위 질문은 예시입니다. 내 사주로 풀어본 뒤, 원하면 네 가지 상세 풀이를 한 번에 {won(CAT_INFO.daepyo.price)}에 열 수 있어요.</p>
  </section>;
}
