import { bundleComparison } from '@/lib/strategy-info';
import Link from 'next/link';
import { won } from '@/lib/constants';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { TigerScene } from './TigerMotion';
import './service-shelf.css';

const options = [
  { key:'calendar', need:'견적은 보냈는데 답이 없어요. 언제 다시 연락할까요?', text:'30일 달력은 무료예요. 상세 풀이에서 견적·서명·수금에 맞는 날과 거래처에 건넬 말을 읽어요.' },
  { key:'daepyo', need:'작년보다 더 일했는데, 왜 내 몫은 줄었을까요?', text:'대표님 사주에서 일이 늘 때 돈이 새기 쉬운 지점을 짚어요. 계약을 따는 일부터 내 몫을 남기는 일까지 일곱 고민을 한 권에 담았어요.' },
  { key:'decade', need:'지금 하는 일로 다시 한번 전성기를 맞을 수 있을까요?', text:'올해 재물운은 무료예요. 대운이 바뀌는 시기와 다음 9년의 기회를 한 해씩 비교해요.' },
  { key:'newyear', need:'2027년, 어느 달에 일을 넓힐까요?', text:'개인 보고서의 1~2월은 무료예요. 구매하면 3~12월과 새 거래·재계약, 수금과 채용을 함께 봐요.' },
  { key:'duo', need:'돈은 반씩 나누는데, 왜 일은 내게만 몰릴까요?', text:'두 사람의 사주를 나란히 놓고 누가 일을 맡고 비용을 나눌지, 앞으로 3년의 흐름은 어떻게 다른지 짚어요.' },
  { key:'annual', need:'다음 계약을 받기 전에 사람을 더 뽑아도 될까요?', text:'지금부터 열두 절기월을 봐요. 매달 사업·재물·계약·동업에서 확인할 질문을 하나씩 짚습니다.' },
  { key:'strategy', need:'큰 주문을 함께 맡기 전에, 둘이 무엇부터 정할까요?', text:'대표 사주·동업자 심층 궁합·연간 사업운 분석과 90일 자금 계산표를 한 번에 봐요.' },
] as const satisfies readonly {key:CatKey; need:string; text:string}[];

export default function ServiceShelf({ compact=false }:{ compact?:boolean }) {
  return <section className="service-shelf" id="paid-services" aria-labelledby="shelf-heading">
    <header className="shelf-heading">
      <div><span>상세 사주 · 선택 구매</span><h2 id="shelf-heading">{compact?'내 사업과 동업을 볼 때':'어떤 결정이 고민인가요?'}</h2></div>
      <TigerScene mood="read" />
    </header>
    <p>궁금한 풀이의 내용과 예시를 먼저 읽어보세요. 여기서 결제되지 않아요.</p>
    <div className="shelf-options">
      {options.filter(item => !compact || item.key==='daepyo' || item.key==='strategy').map(({key,need,text})=>
        <Link key={key} href={'/product/'+key}>
          <b>{need}</b>
          <small>{text}</small>
          {key==='strategy' && <small>{bundleComparison} 같은 대상의 단품을 이미 샀다면 결제액을 확인해 차감해요.</small>}
          <span>{CAT_INFO[key].name}</span>
          <strong>{won(CAT_INFO[key].price)} <span aria-hidden="true">→</span></strong>
        </Link>
      )}
    </div>
    <p>부가세 포함 · 한 번 결제 · 자동 갱신 없음</p>
    <footer><Link href={compact?'/pricing#paid-services':'/pricing#prices'}>전체 상품과 가격 보기</Link><Link href="/find">결제한 사주 다시 찾기</Link></footer>
  </section>;
}
