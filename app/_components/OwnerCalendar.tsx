'use client';
import { useState } from 'react';
import { calendarTopics, topicYears, yearMatches, yearView } from '@/lib/owner-calendar';
import type { OwnerCycle } from '@/lib/owner-cycle';
import './owner-calendar.css';

export default function OwnerCalendar({ rhythm, start = 0 }: { rhythm: OwnerCycle; start?: number }) {
  const years = rhythm.years;
  const [index, setIndex] = useState(start);
  const topic = calendarTopics[index] ?? calendarTopics[0];
  const matching = topicYears(years, topic);
  const [picked, pick] = useState<number | null>(null);
  const y = years.find(row => row.year === picked) ?? matching[0] ?? years[0];
  const view = yearView(rhythm, y, topic);
  return <section className="oc" aria-label="주제별 연도 탐색">
    <h4>{years[0].year}~{years[years.length - 1].year}년, 어떤 해가 궁금하세요?</h4>
    <div className="oc-tabs" role="group" aria-label="연도별 운세 주제">
      {calendarTopics.map((t, i) => <button type="button" key={t} aria-pressed={topic === t}
        onClick={() => { setIndex(i); pick(null); }}>{t}</button>)}
    </div>
    <p className="oc-guide">{matching.length ? '꽃 표시가 있는 해에 이 주제와 관련된 십성이 보여요.' : '이 기간에는 해당 십성이 천간이나 지지 본기에 직접 나타나지 않아요. 기회가 없다는 뜻은 아니에요.'}</p>
    <div className="oc-years" role="group" aria-label="풀이 연도 선택">
      {years.map(row => {
        const matches = yearMatches(row, topic);
        return <button key={row.year} type="button" aria-pressed={row.year === y.year}
          aria-label={row.year + '년 ' + row.name + (matches ? ' · ' + topic + ' 관련' : '')}
          onClick={() => pick(row.year)}>
          <b>{row.year}</b><span>{matches && <i aria-hidden="true">✿</i>}{row.name}</span>
        </button>;
      })}
    </div>
    <div className="oc-answer" aria-live="polite" aria-atomic="true">
      <strong>{y.year}년 {y.name}({y.hanja}) · {topic}</strong>
      <small>{view.basis ? '✿ ' + view.basis : '천간 ' + y.star + '의 관점에서 살펴봤어요.'}</small>
      <p><b>{view.emphasis.title}</b> {view.emphasis.question}</p>
      {view.other && <p><b>{view.other.title}</b> {view.other.question}</p>}
      {view.change && <p><b>{view.change.from.y}년 {view.change.from.m}월 무렵, {view.change.ganjiKo} 대운으로 바뀌어요.</b> {view.change.tip}</p>}
    </div>
    <details>
      <summary>꽃 표시의 의미</summary>
      <p>태어난 날의 천간인 일간을 기준으로 그해 천간과 지지 속 중심 기운인 본기를 각각 비교했어요. 사업운은 결과물을 만드는 식상과 배움을 뜻하는 인성, 금전운은 재성, 계약운은 관성, 동업운은 비겁을 살폈어요.</p>
      <p>꽃이 없는 해에도 그해의 십성을 선택한 주제에 적용해 질문을 만들었어요. 꽃은 살펴볼 주제를 표시하며 길흉이나 수익률을 뜻하지 않아요. 해의 경계는 입춘이고, 대운이 바뀌는 달은 추정치예요.</p>
    </details>
  </section>;
}
