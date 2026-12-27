import { PRICE_MYEONGDANG_TOP, won } from '@/lib/constants';
import MenuLink from './MenuLink';
import './spot-banner.css';

export default function SpotBanner() {
  return <MenuLink className="spot-banner" href="/myeongdang">
    <span className="spot-picture" aria-hidden="true">
      <img src="/tiger/house.webp" width="510" height="338" alt=""/>
      <svg viewBox="0 0 24 30" width="22" height="28">
        <path d="M12 29C10 26 1 17 1 12a11 11 0 0 1 22 0c0 5-9 14-11 17Z" fill="#b83219" stroke="white" strokeWidth="1.6"/>
        <circle cx="12" cy="12" r="4" fill="#fff4d4"/>
      </svg>
    </span>
    <span className="spot-copy">
      <b>내 사주에 맞는 명당 찾기</b>
      <small>전국 TOP 5 무료 · 맞춤 1위 {won(PRICE_MYEONGDANG_TOP)}</small>
    </span>
    <span className="spot-go" aria-hidden="true">→</span>
  </MenuLink>;
}
