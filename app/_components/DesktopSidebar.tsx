'use client';
import Link from 'next/link';
import MenuLink from '@/app/_components/MenuLink';
import { bizFooterLine } from '@/lib/bizinfo';
import { usePathname } from 'next/navigation';
import BrandMark from './BrandMark';
import { IC, CARD_START, GROUPS, MINE } from '@/lib/nav';

// 데스크톱(≥900px) 전용 좌측 내비. 모바일에서는 CSS로 숨김.
// 홈·전체 메뉴와 같은 이름·아이콘·묶음을 쓴다. 현재 페이지가 속한 묶음은 펼친다.
// 보관함·리포트 찾기·문의는 항상 보이는 마지막 묶음에 둔다.

// /en/, /zh/ 는 한국어 껍데기를 물려받으면 안 된다. 사정률·투찰은 조달청 복수예비가격이 있어야 성립하는
// 한국 전용 상품이라 바깥에서는 팔지 않는다. 그래서 CTA도 계산기로 보낸다.
type Loc = { brand: string; sub: string; cta: string; ctaHref: string; disc: string; biz: string;
  nav: { href: string; label: string; d: string }[] };
const LIC = {
  calc: 'M6 3h12v18H6zM9 7h6M9 11h2M13 11h2M9 15h2M13 15h2',
  cal: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  diff: 'M4 6h7v12H4zM13 6h7v12h-7M11 12h2',
};
const LOC: Record<'en' | 'zh', Loc> = {
  en: {
    brand: 'BaZi', sub: 'Four Pillars · true solar time',
    cta: 'Free BaZi calculator', ctaHref: '/en/bazi',
    nav: [
      { href: '/en/bazi', label: 'Calculator', d: LIC.calc },
      { href: '/en/date-picker', label: 'Date picker', d: LIC.cal },
      { href: '/en/why-charts-differ', label: 'Why charts differ', d: LIC.diff },
    ],
    disc: 'For reference and interest. Not professional advice.',
    biz: 'Nine Goods · Daejeon, Korea',
  },
  zh: {
    brand: '八字', sub: '四柱 · 真太陽時',
    cta: '免費八字排盤', ctaHref: '/zh/bazi',
    nav: [
      { href: '/zh/bazi', label: '八字排盤', d: LIC.calc },
      { href: '/en/date-picker', label: '擇日 (EN)', d: LIC.cal },
      { href: '/zh/why-charts-differ', label: '各家排盤為何不同', d: LIC.diff },
    ],
    disc: '僅供參考，非專業建議。',
    biz: 'Nine Goods · 韓國大田',
  },
};

export default function DesktopSidebar() {
  const path = usePathname() || '/';
  const quick = MINE.filter(n => ['/vault','/pricing','/more'].includes(n.href));
  const active = (h: string) => path === h || (h !== '/' && path.startsWith(h + '/'));
  const hideShell = path.startsWith('/admin') || path === '/login' || path === '/signup';
  if (hideShell) return null;

  // 외국어 구역: 같은 .dsidebar 골격을 쓰되 문구와 링크만 갈아끼운다. 레이아웃 그리드가 그대로 유지된다.
  const loc = path.startsWith('/zh') ? LOC.zh : path.startsWith('/en') ? LOC.en : null;
  if (loc) return (
    <aside className="dsidebar" lang={path.startsWith('/zh') ? 'zh-Hant' : 'en'}>
      <a href="/#home" className="dbrand"><span className="ds"><BrandMark size={44} /></span><span className="dbt">{loc.brand}<small>{loc.sub}</small></span></a>
      <Link href={loc.ctaHref} className="dcta"><span className="dci" aria-hidden="true">福</span> {loc.cta}</Link>
      <nav className="dnav">
        {loc.nav.map(n => (
          <Link key={n.href} href={n.href} className={'dnavi' + (path === n.href ? ' on' : '')}>
            <svg viewBox="0 0 24 24"><path d={n.d} /></svg>{n.label}
          </Link>
        ))}
      </nav>
      <div className="dfoot">
        {loc.disc}
        <div className="dfoot-biz">{loc.biz}</div>
      </div>
    </aside>
  );
  return (
    <aside className="dsidebar">
      <a href="/#home" className="dbrand"><span className="ds"><BrandMark size={44} /></span><span className="dbt">낙찰사주<small>사업을 하는 사장님의 사주</small></span></a>
      <Link href={CARD_START.href} className="dcta dcta-start">{CARD_START.label}<span aria-hidden="true">→</span></Link>
      <nav className="dnav dnav-g" aria-label="서비스 메뉴">
        <a href="/#home" className={'dnavi' + (path === '/' ? ' on' : '')} aria-current={path === '/' ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={IC.home} /></svg>홈</a>
        <MenuLink href="/myeongdang" className={'dnavi' + (active('/myeongdang') ? ' on' : '')} aria-current={active('/myeongdang') ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={IC.compass} /></svg>개운 명당 지도
        </MenuLink>
        {quick.map(n => <Link key={n.href} href={n.href} className={'dnavi' + (active(n.href) ? ' on' : '')} aria-current={active(n.href) ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={n.d} /></svg>{n.href==='/pricing'?'전체 가격':n.href==='/vault'?'내 보관함':n.label}
        </Link>)}
        {GROUPS.map(g => (
          <details key={path + g.key} className="dnav-group" open={g.items.some(n => n.href!=='/myeongdang' && active(n.href))}>
            <summary>{g.title}</summary>
            {g.items.filter(n=>n.href!=='/myeongdang').map(n => (
              <MenuLink key={n.href} href={n.href} className={'dnavi' + (active(n.href) ? ' on' : '')} aria-current={active(n.href) ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={n.d} /></svg>{n.label}
              </MenuLink>
            ))}
          </details>
        ))}
        <div className="dgrp">
          <div className="dgt">구매 내역·도움말</div>
          {MINE.filter(n=>!quick.includes(n)).map(n => <Link key={n.href} href={n.href} className={'dnavi' + (active(n.href) ? ' on' : '')} aria-current={active(n.href) ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={n.d} /></svg>{n.label}</Link>)}
        </div>
      </nav>
      <div className="dfoot">
        명리 기반 참고 정보입니다.<br />투찰금액 산정 근거가 아닙니다.
        <div className="dlinks"><Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보</Link> · <Link href="/refund">청약철회·환불</Link> · <Link href="/pricing">이용안내</Link></div>
        <div className="dfoot-biz">{bizFooterLine()}</div>
      </div>
    </aside>
  );
}
