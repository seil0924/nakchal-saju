import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import { TigerScene } from '@/app/_components/TigerMotion';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import '../contact/support.css';
import '../faq/help.css';

export const metadata = {
  title: '대표 사주 리포트 | 사업운·금전운·계약운·동업운',
  description: '업종을 고를 때부터 거래처와 정산할 때까지, 내 사주로 어떤 질문에 답할 수 있는지 살펴보세요.',
  alternates: { canonical: '/full' },
};

const questions = [
  ['business', '사업운', '내 기술을 직접 팔까, 가르칠까?', '같은 결과물을 보고 고객이 무엇을 물어보는지에 따라 첫 상품과 시험할 방법을 살펴봐요.'],
  ['money', '금전운', '큰 주문을 받고도 왜 통장이 비었을까?', '매출이 생긴 날과 실제로 돈이 들어온 날 사이에 내가 먼저 부담한 비용을 짚어요.'],
  ['contract', '계약운', '“검수 후 지급”이면 언제 받을 수 있을까?', '무엇을 완료로 볼지, 누가 확인할지, 거래처에 어떻게 물어볼지 사례로 읽어요.'],
  ['partner', '동업운', '비용과 결정권도 반씩 나누면 될까?', '직접 맡을 일과 함께 결정할 일을 나누고 동업자에게 건넬 말을 찾아봐요.'],
];
export default function FullIntro() {
  return <div className="app"><SiteTop />
    <main className="support-page help-page">
      <span className="help-eyebrow">복호랑이의 대표 사주</span>
      <h1>사장님이 혼자 고민한<br/>네 가지 질문</h1>
      <TigerScene mood="read" />
      <p className="support-lead">내가 일을 따오는 힘이 때로는 비용이 되는 순간을 살펴봐요. 최근에 마친 거래 한 건을 떠올리고 가장 궁금한 주제를 골라 보세요.</p>
      <section className="support-card">
        <h2>어떤 이야기부터 읽을까요?</h2>
        <ol className="guide-steps">{questions.map(([key,title,question,body]) =>
          <li key={key}><h3>{title} · {question}</h3><p>{body}</p><Link href={'/reading?cat=daepyo&q=card-' + key}>이 질문으로 무료 풀이 시작 →</Link></li>)}</ol>
        <p className="support-caption">위 질문은 예시예요. 일간과 태어난 달, 두드러지는 십성에 따라 내게 맞는 사례를 보여드려요.</p>
      </section>
      <section className="support-card">
        <h2>한 리포트에 어디까지 담기나요?</h2>
        <div className="guide-compare">
          <article><span className="guide-label">무료</span><h3>나의 명식과 기본 풀이</h3><p>오행과 일하는 성향, 나와 닮은 사업가, 연도별 흐름을 볼 수 있어요. 상세 풀이 한 대목도 먼저 읽어보세요.</p></article>
          <article><span className="guide-label">{won(CAT_INFO.daepyo.price)} · 1회 결제</span><h3>대표 한 분의 상세 풀이</h3><ul>{CAT_INFO.daepyo.gives.map(g => <li key={g}>{g}</li>)}</ul></article>
        </div>
        <p>네 주제가 모두 포함된 금액이에요. 구매한 리포트는 <Link href="/vault">보관함</Link>이나 <Link href="/find">구매 기록</Link>에서 다시 보세요.</p>
        <Link className="guide-start" href="/reading?cat=daepyo">내 대표 사주 무료로 시작 →</Link>
        <Link href="/samples?product=daepyo#sample-report">구매 전 예시 보기 →</Link>
      </section>
      <section className="support-card">
        <h2>다른 정보가 필요한 별도 풀이</h2>
        <div className="guide-reopen-links">
          <Link href="/product/daeun">설립일로 보는 회사 대운</Link><Link href="/product/gunghap">상대 생일까지 넣는 동업 궁합</Link>
          <Link href="/product/calendar">계약 날짜와 사업운 달력</Link><Link href="/product/taekil">투찰 택일</Link>
        </div>
        <Link href="/pricing#prices">상품별 범위와 요금 보기 →</Link>
      </section>
      <p className="support-fine">전통 명리를 바탕으로 일하는 습관을 돌아보는 참고 풀이입니다. 수익이나 계약 성사를 예측하지 않습니다.</p>
    </main>
  </div>;
}
