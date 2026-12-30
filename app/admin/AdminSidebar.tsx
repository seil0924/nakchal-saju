'use client';
import BrandMark from '@/app/_components/BrandMark';
import { usePathname } from 'next/navigation';

const BASIC = [
  { href: '/admin', label: '대시보드', d: 'M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z' },
  { href: '/admin/members', label: '회원 관리', d: 'M9 8a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 11h5M18.5 8.5v5' },
  { href: '/admin/payments', label: '결제·주문 내역', d: 'M3 6h18v12H3zM3 10h18' },
  { href: '/admin/visitors', label: '방문자·클릭·이탈', d: 'M5 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6M2 17v-2a4 4 0 0 1 8 0v2M13 6h5a4 4 0 0 1 0 8h-5m3-3-3 3 3 3' },
  { href: '/admin/blog', label: '블로그 글별 성과', d: 'M4 3h16v18H4zM8 8h8M8 12h8M8 16h4' },
  { href: '/admin/views', label: '조회수', d: 'M3 17l5-6 4 4 5-8M3 21h18' },
  { href: '/admin/funnel', label: '구매 전환 흐름', d: 'M3 4h18l-7 8v7l-4 2v-9z' },
  { href: '/admin/reviews', label: '후기', d: 'M4 5h16v11H9l-5 4z' },
];
const OWN = [
  { href: '/admin/clients', label: '발주처 DB', d: 'M3 21V7l9-4 9 4v14M3 21h18M9 21v-5h6v5' },
  { href: '/admin/reports', label: '리포트 원문 조회', d: 'M6 2h9l5 5v15H6zM9 12h7M9 16h7' },
];

export default function AdminSidebar() {
  const path = usePathname() || '/admin';
  const on = (h: string) => (h === '/admin' ? path === '/admin' : path.startsWith(h));
  // 공유 레이아웃·라우터 캐시의 과거 집계를 쓰지 않고 매번 새 문서로 진입한다.
  const item = (n: { href: string; label: string; d: string }) => (
    <a key={n.href} href={n.href} aria-current={on(n.href) ? 'page' : undefined} className={'anav' + (on(n.href) ? ' on' : '')}>
      <svg viewBox="0 0 24 24"><path d={n.d} /></svg>{n.label}
    </a>
  );
  return (
    <aside className="aside">
      <a href="/#home" className="abrand"><BrandMark size={44} /><span className="n">낙찰사주<em>ADMIN</em></span></a>
      <div className="agrp">기본 관리</div>
      {BASIC.map(item)}
      <div className="agrp">낙찰사주 관리</div>
      {OWN.map(item)}
      <div className="afoot"><a href="/#home" aria-label="낙찰사주 홈"><BrandMark size={30} /></a><span>운영자</span></div>
    </aside>
  );
}
