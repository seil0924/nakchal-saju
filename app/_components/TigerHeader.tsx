import Link from 'next/link';
import BrandMark from './BrandMark';

export default function TigerHeader({home=false}:{home?:boolean}){
  return (
      <header className="h6-top">
        <a href="/#home" className="h6-brand" aria-label="낙찰사주 홈"><BrandMark size={40} /><span>낙찰사주</span></a>
        {home ? <Link href="/pricing#prices" className="h6-challenge">전체 가격</Link> : <>
        <Link href="/fortune/2027" className="h6-challenge h6-year-top">2027년 신년운세</Link>
        <Link href="/ceo" className="h6-challenge">닮은 사업가 찾기</Link>
        </>}
        <Link href="/more" className="h6-menu" aria-label="전체 메뉴">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </Link>
      </header>
  );
}
