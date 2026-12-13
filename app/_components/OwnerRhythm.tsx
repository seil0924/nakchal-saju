import OwnerCalendar from './OwnerCalendar';
import type { OwnerCycle } from '@/lib/owner-cycle';

const month = ({ y, m }: { y: number; m: number }) => `${y}년 ${m}월`;

export default function OwnerRhythm({ rhythm, topic, focus, onEdit, birthLabel }: {
  rhythm?: OwnerCycle; topic?: number; focus?: string; onEdit?: () => void; birthLabel?: string;
}) {
  if (!rhythm) return null;
  const { timeNote, years, cycle } = rhythm;
  const entry = topic ?? (focus === 'card-money' ? 1 : focus === 'card-contract' ? 2 : focus === 'card-partner' ? 3 : 0);
  const current = cycle?.blocks[cycle.index];
  const next = cycle && !cycle.finished ? cycle.blocks[cycle.index + 1] : null;
  const wealth = (star: string) => star === '정재' || star === '편재';
  const rule = (star: string) => star === '정관' || star === '편관';
  const agreements = years.filter(y => rule(y.star) || rule(y.branchStar));
  const money = years.filter(y => wealth(y.star) || wealth(y.branchStar));
  const stars = money.flatMap(y => [y.star, y.branchStar]);

  return <section className="owner-rhythm" aria-label="개인 대운과 해마다 보는 사업운">
    <header>
      <img src="/tiger/timing.webp" alt="" width="116" height="77" />
      <h3>10년 운세와 올해 사업운</h3>
      {birthLabel && <p>{birthLabel}</p>}
      <p>{timeNote}</p>
    </header>
    {cycle ? <>
      <h4>{current ? `지금은 ${current.ganjiKo}(${current.ganji}) 대운` : cycle.finished ? '지난 대운 돌아보기' : '첫 대운을 앞두고 있어요'}</h4>
      {current && <p><strong>{month(current.from)}부터 약 10년 · {current.star}</strong><br />이번 주제는 ‘{current.title}’입니다. {current.tip}</p>}
      {next && <p><strong>{month(next.from)} 무렵, {next.ganjiKo}({next.ganji}) 대운</strong><br />{next.star}의 관점에서 보면 ‘{next.title}’에 눈길이 가는 때예요. {next.tip}</p>}
      <details>
        <summary>첫 대운과 10년 단위 흐름 보기</summary>
        <p>태어난 해의 천간과 성별을 기준으로 {cycle.forward ? '순행' : '역행'}해요. {cycle.forward ? '다음' : '직전'} 절입일인 {month(cycle.jeol)} {cycle.jeol.d}일까지 약 {cycle.days}일을 사흘당 1년으로 환산하면 태어난 뒤 약 {cycle.span}부터 시작해요.</p>
        <ol>{cycle.blocks.map((b, i) =>
          <li key={b.ganji} aria-current={i === cycle.index ? 'date' : undefined}>
            <span>{month(b.from)}</span><b>{b.ganjiKo}({b.ganji})</b><span>{i === cycle.index ? '현재 · ' : ''}{b.star}</span>
          </li>)}</ol>
        <small>월 단위로 표시한 시작 시점은 절입 계산과 반올림 방식에 따라 달라질 수 있어요.{cycle.estimated && ' 생시를 몰라 정오를 썼어요. 실제 시작 시점과 약 두 달 차이가 날 수 있어요.'}</small>
      </details>
    </> : <p>성별을 선택하면 첫 대운이 언제 시작되는지, 지금과 다음 10년의 주제도 함께 볼 수 있어요.</p>}
    {!cycle && onEdit && <button type="button" className="tiger-link" onClick={onEdit}>성별 입력하고 10년 운세 보기 →</button>}
    <OwnerCalendar key={entry} rhythm={rhythm} start={entry} />
    <details>
      <summary>금전운 · 정재와 편재를 살필 해</summary>
    {money.length ? <>
      <p>내 일간이 다루는 오행을 재성이라고 해요. 해마다 겉에 보이는 천간과 지지 속 중심 기운인 본기를 나눠 봤어요.</p>
      <ul className="cycle-money">{money.map(y => <li key={y.year}>
        <b>{y.year}년 {y.name}</b>
        <span>{[wealth(y.star) && `천간 ${y.star}`, wealth(y.branchStar) && `지지 본기 ${y.branchStar}`].filter(Boolean).join(' · ')}</span>
      </li>)}</ul>
      <p>{stars.includes('편재') && '편재가 드는 해에는 새 거래와 자금 회전을 살펴보세요. '}{stars.includes('정재') && '정재가 드는 해에는 정기 수입과 정산 조건을 점검해 보세요.'}</p>
    </>
      : <p>앞으로 8년의 천간과 지지 본기에는 재성이 직접 드러나지 않아요. 그 기간에 돈을 못 번다는 뜻은 아니에요. 기술, 신뢰, 협업 중 어떤 준비가 수입으로 이어질지 살펴보세요.</p>}
    </details>
    <details>
      <summary>계약과 책임을 살필 해{agreements.length ? ' · ' + agreements.map(y => y.year).join(' / ') : ''}</summary>
      <p>관성을 약속과 책임의 관점으로 읽었어요. {agreements.length ? '책임이 늘 때 어떤 합의가 필요할지 생각해 보세요.' : '이 기간에는 관성이 천간과 지지 본기에 직접 보이지 않아요. 계약 시기는 실제 일정과 검수 조건을 먼저 보고 정하세요.'}</p>
      {agreements.map(y => <div className="cycle-year" key={y.year}>
        <b>{y.year}년 {y.name} · {[rule(y.star) && '천간 ' + y.star, rule(y.branchStar) && '지지 본기 ' + y.branchStar].filter(Boolean).join(' · ')}</b>
        {[y.star,y.branchStar].includes('정관') && <p>기존 거래처의 갱신 조건과 증빙 기한을 점검해 보세요. 오래된 계약일수록 지금 하는 일과 처음 약속한 일이 다를 수 있어요.</p>}
        {[y.star,y.branchStar].includes('편관') && <p>일을 늘리기 전 급한 요청에 대응할 인력과 비용을 따져 보세요. 납기가 앞당겨질 때 바뀌는 조건을 먼저 맞춰 두세요.</p>}
      </div>)}
    </details>
    <details>
      <summary>{years[0].year}~{years[years.length - 1].year}년 사업운 펼치기</summary>
      {years.map(y => <div className="cycle-year" key={y.year}>
        <b>{y.year}년 {y.name}({y.hanja}) · {y.star}</b>
        <p>{y.tip}</p>
      </div>)}
    </details>
    <small>대운과 연도별 사업운의 제목은 일간과 천간의 관계로 읽었어요. 전통 명리 참고 풀이이며 실제 매출이나 수익을 예측하지 않아요.</small>
  </section>;
}
