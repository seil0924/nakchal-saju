'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect } from 'react';
import { PRICE_MYEONGDANG_TOP, won } from '@/lib/constants';
import type { OwnerConcern } from '@/lib/owner-concern';
import MenuLink from '@/app/_components/MenuLink';
import LogoutButton from '@/app/mypage/LogoutButton';
import ServiceShelf from '@/app/_components/ServiceShelf';
import SiteTop from '@/app/_components/SiteTop';
import { CARD_START, GROUPS, MINE, type NavItem } from '@/lib/nav';
import './menu.css';

const shortcuts = [
  ['contracts', '계약운', 'consult'],
  ['income', '금전운', 'luck'],
  ['continue', '사업운', 'think'],
  ['trust', '동업운', 'team'],
  ['year', '2027 신년', 'timing'],
  ['start', '창업운', 'house'],
] as const satisfies readonly [OwnerConcern | 'year', string, string][];

function MenuLinks({ items }: { items: NavItem[] }) {
  return <ul className="menu-links">{items.map(n => (
    <li key={n.href}><MenuLink href={n.href}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={n.d} /></svg>
      <span><b>{n.label}</b><small>{n.sub}</small></span><span className="menu-arrow" aria-hidden="true">→</span>
    </MenuLink></li>
  ))}</ul>;
}

export default function MoreClient({ initial }: { initial: { loggedIn: boolean; email?: string; name?: string } }) {
  const acct = initial.loggedIn ? initial : null;
  useEffect(() => {
    // 이전에 공유한 /more#free 등의 주소로 오면 해당 묶음까지 연다.
    function revealGroup() {
      const details = document.getElementById(window.location.hash.slice(1))?.closest('details');
      if (!details) return;
      details.open = true;
      details.scrollIntoView({block:'start'});
    }
    revealGroup();
    window.addEventListener('hashchange', revealGroup);
    return () => window.removeEventListener('hashchange', revealGroup);
  }, []);
  return (
    <div className="app menu-page">
      <SiteTop menuPage />
      <main className="menu-content" id="main-content" tabIndex={-1}>
        <header className="menu-intro">
          <h1 aria-label="전체 메뉴">사장님, 오늘<br/>어떤 운을 볼까요?</h1>
          <Image src="/tiger/smile.webp" width={768} height={512} sizes="(max-width: 800px) 55vw, 360px" alt="" priority />
        </header>
        <div className="menu-portal">
          <div className="menu-title"><h2>무료로 먼저 보기</h2><Link href="/pricing#prices">유료 가격표 <span aria-hidden="true">›</span></Link></div>
          <nav className="menu-pictures" aria-label="무료 운세 바로가기">
            {shortcuts.map(([id,label,picture])=><Link key={id} href={id==='year'?'/fortune/2027':'/#ask-'+id}>
              <img src={'/tiger/'+picture+'.webp'} width="150" height="110" alt=""/>{label}
            </Link>)}
          </nav>
          <nav className="menu-quick" aria-label="자주 찾는 메뉴">
            <Link href="/vault">읽던 풀이 이어보기 <small>내 보관함</small></Link>
            <Link href="/column">사장님 이야기 <small>칼럼</small></Link>
            <MenuLink href="/myeongdang">개운 명당 지도 <small>맞춤 1위 {won(PRICE_MYEONGDANG_TOP)}</small></MenuLink>
          </nav>
        </div>
        <div className="menu-groups">
          <h2>전체 메뉴</h2>
          <details className="menu-group" id="reports">
            <summary>구매 내역과 내 보관함</summary>
            <MenuLinks items={MINE.filter(n => n.href === '/vault' || n.href === '/find')} />
            {acct && <div className="menu-account"><span>{acct.name || '대표님'}<small>{acct.email}</small></span><LogoutButton className="acctbtn ghost" /></div>}
          </details>
          {GROUPS.map(g => (
            <details id={g.key} key={g.key} className="menu-group">
              <summary>{g.title}</summary>
              <MenuLinks items={g.items.filter(n=>n.href!=='/myeongdang')} />
            </details>
          ))}
          <details className="menu-group">
            <summary>유료 풀이 비교</summary>
            <ServiceShelf />
          </details>
          <details id="help" className="menu-group">
            <summary>처음 이용하는 방법 · 도움말</summary>
            <p>처음이라면 홈에서 지금 내 상황에 맞는 고민을 누르세요. 일곱 가지 기본 풀이를 모두 무료로 읽을 수 있어요.</p>
            <Link className="menu-start" href={CARD_START.href}>{CARD_START.label}<span aria-hidden="true">→</span></Link>
            <ul className="menu-help-links">
              <li><Link href="/pricing">이용안내·요금 →</Link></li>
              <li><Link href="/samples">상품별 리포트 예시·비교 →</Link></li>
              <li><Link href="/faq">자주 묻는 질문 →</Link></li>
              <li><Link href="/method">계산 방법 →</Link></li>
              <li><Link href="/glossary">용어사전 →</Link></li>
              <li><Link href="/about">낙찰사주 소개·공식 채널 →</Link></li>
              <li><Link href="/why">입찰 대표의 고민별 안내 →</Link></li>
              <li><Link href="/bokchae">복채 →</Link></li>
              <li><Link href="/contact">문의하기 →</Link></li><li><Link href="/refund">환불 안내·요청 방법 →</Link></li>
            </ul>
          </details>
        </div>
        <footer className="menu-footer"><Link href="/terms">이용약관</Link><Link href="/privacy">개인정보처리방침</Link><Link href="/refund">청약철회·환불</Link><p>명리 기반 참고 정보입니다. 투찰금액 산정 근거가 아닙니다.</p></footer>
      </main>
    </div>
  );
}
