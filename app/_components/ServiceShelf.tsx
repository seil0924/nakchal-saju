import Link from 'next/link';
import { won } from '@/lib/constants';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { TigerScene } from './TigerMotion';
import './service-shelf.css';

const options = [
  { key:'calendar', need:'견적을 보낼 날과 계약할 날은?', text:'30일 달력은 무료예요. 견적·서명·수금에 맞는 날짜와 그 이유를 이어 봅니다.' },
  { key:'daepyo', need:'내 사업은 언제부터 풀릴까요?', text:'일곱 고민의 답과 연도별 근거, 사업·금전·계약·동업운을 한 권으로 읽어요.' },
  { key:'decade', need:'언제 돈이 들어오고 내 몫으로 남을까요?', text:'올해 재물운은 무료예요. 다음 9년과 대운이 바뀌는 시기를 비교해요.' },
  { key:'newyear', need:'2027년, 어느 달에 일을 넓힐까요?', text:'개인 보고서의 1~2월은 무료예요. 구매하면 3~12월과 새 거래·재계약, 수금과 채용을 함께 봐요.' },
  { key:'duo', need:'둘이서 일할 때 이익은 어떻게 나눌까요?', text:'두 사람의 사주로 역할과 정산 기준을 짚고, 앞으로 3년을 나란히 봅니다.' },
] as const satisfies readonly {key:CatKey; need:string; text:string}[];

export default function ServiceShelf({ compact=false }:{ compact?:boolean }) {
  return <section className="service-shelf" id="paid-services" aria-labelledby="shelf-heading">
    <header className="shelf-heading">
      <div><span>상세 사주 · 선택 구매</span><h2 id="shelf-heading">{compact?'처음이라면 대표 사주':'어떤 결정이 고민인가요?'}</h2></div>
      <TigerScene mood="read" />
    </header>
    <p>궁금한 풀이의 내용과 예시를 먼저 읽어보세요. 여기서 결제되지 않아요.</p>
    <div className="shelf-options">
      {options.filter(item => !compact || item.key==='daepyo').map(({key,need,text})=>
        <Link key={key} href={'/product/'+key}>
          <b>{need}</b>
          <small>{text}</small>
          <span>{CAT_INFO[key].name}</span>
          <strong>{won(CAT_INFO[key].price)} <span aria-hidden="true">→</span></strong>
        </Link>
      )}
    </div>
    <p>부가세 포함 · 한 번 결제 · 자동 갱신 없음</p>
    <footer><Link href={compact?'/pricing#paid-services':'/pricing#prices'}>전체 상품과 가격 보기</Link><Link href="/find">결제한 사주 다시 찾기</Link></footer>
  </section>;
}
