import Link from 'next/link';
import { listings, shelf, startPrice } from '@/lib/offer-menu';
import { TigerScene } from './TigerMotion';
import './service-shelf.css';

export default function ServiceShelf({ compact=false }:{ compact?:boolean }) {
  return <section className="service-shelf" id="paid-services" aria-labelledby="shelf-heading">
    <header className="shelf-heading">
      <div><h2 id="shelf-heading">{compact?'유료 풀이 두 가지':'유료 풀이 미리보기'}</h2>
        <p>누르면 결제 전에 내용과 예시를 볼 수 있어요.</p>
      </div>
      <TigerScene mood="read" />
    </header>
    <div className="shelf-options">
      {shelf.filter(({key})=>!compact || key==='daepyo' || key==='strategy').map(item=>
        <Link key={item.key} href={item.href}>
          <b>{'name' in item ? item.name : listings[item.key].name}</b>
          <strong>{startPrice(item.key)}{(item.key==='balju'||item.key==='gunghap')?'부터':''} <span aria-hidden="true">→</span></strong>
          <small>{'detail' in item ? item.detail : listings[item.key].detail}</small>
        </Link>
      )}
    </div>
    <p>부가세 포함 · 한 번 결제 · 자동 갱신 없음</p>
    <footer><Link href="/pricing#prices">전체 상품과 가격 보기</Link><Link href="/find">구매 기록 찾기</Link></footer>
  </section>;
}
