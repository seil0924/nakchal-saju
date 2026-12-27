import { bundleComparison } from '@/lib/strategy-info';
import Link from 'next/link';
import { won } from '@/lib/constants';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { TigerScene } from './TigerMotion';
import './service-shelf.css';

const options = [
  ['calendar','견적·서명·수금에 맞는 날과 거래처에 건넬 말'],
  ['daepyo','한 사람의 일곱 고민과 사업·금전·계약·동업운'],
  ['decade','올해부터 10년간의 재물운과 대운이 바뀌는 때'],
  ['newyear','내 사주로 1~2월은 무료, 3~12월과 분기 비교는 유료'],
  ['duo','두 사람의 역할과 보수, 앞으로 3년의 흐름'],
  ['annual','이번 절기월부터 열두 달의 거래 사례와 질문 48개'],
  ['strategy','대표 사주·동업자 심층 궁합·연간 사업운 분석과 90일 자금 계산표'],
] as const satisfies ReadonlyArray<readonly [CatKey,string]>;

export default function ServiceShelf({ compact=false }:{ compact?:boolean }) {
  return <section className="service-shelf" id="paid-services" aria-labelledby="shelf-heading">
    <header className="shelf-heading">
      <div><h2 id="shelf-heading">{compact?'유료 풀이 두 가지':'유료 풀이 미리보기'}</h2>
        <p>누르면 결제 전에 내용과 예시를 볼 수 있어요.</p>
      </div>
      <TigerScene mood="read" />
    </header>
    <div className="shelf-options">
      {options.filter(([key])=>!compact || key==='daepyo' || key==='strategy').map(([key,text])=>
        <Link key={key} href={'/product/'+key}>
          <b>{CAT_INFO[key].name}</b>
          <strong>{won(CAT_INFO[key].price)} <span aria-hidden="true">→</span></strong>
          <small>{text}{key==='strategy'&&<>. {bundleComparison}</>}</small>
        </Link>
      )}
    </div>
    <p>부가세 포함 · 한 번 결제 · 자동 갱신 없음</p>
    <footer><Link href="/pricing#prices">전체 상품과 가격 보기</Link><Link href="/find">구매 기록 찾기</Link></footer>
  </section>;
}
