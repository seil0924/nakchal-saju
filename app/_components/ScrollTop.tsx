'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/track';
import { gaPurchaseDone, gaPurchaseClear } from '@/lib/ga';

// 라우트(경로) 변경 시 두 가지를 한다.
// ① 스크롤을 상단으로 초기화 — 이동 후 이전 스크롤이 남아 빈 화면처럼 보이던 문제 방지
// ② 무엇을 봤는지 익명으로 기록 — 페이지마다 심지 않고 여기 한 곳에서 경로로 판별한다
export default function ScrollTop() {
  const pathname = usePathname();

  useEffect(() => {
    // 이용안내의 특정 단계 등으로 들어온 링크는 목적지 위치를 유지한다.
    const frame = requestAnimationFrame(() => {
      let id = window.location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch {}
      const target = id ? document.getElementById(id) : null;
      if (target) target.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  // 휴대폰 결제에서 돌아온 자리(?paid=1)에서 GA 에 결제 완료를 남긴다. 실패로 돌아오면(?paid=0) 적어 둔 주문을 지운다.
  useEffect(() => {
    const m = /[?&]paid=([01])/.exec(window.location.search);
    // 리포트 결제 완료는 서버가 실제 열람 권한까지 확인한 뒤 기록한다.
    if (m && !(m[1]==='1' && pathname?.startsWith('/report/'))) (m[1] === '1' ? gaPurchaseDone : gaPurchaseClear)();
  }, [pathname]);

  useEffect(() => {
    if (!pathname) return;
    if (/^\/(admin|api|auth|login)/.test(pathname)) return;   // 운영자·시스템 화면은 세지 않는다

    const seg = pathname.split('/').filter(Boolean);
    const sub = (i: number) => (seg[i] ? decodeURIComponent(seg[i]) : undefined);

    if (seg.length === 0) track('home');
    else if (seg[0] === 'column' && seg[1]) track('column', sub(1));
    else if (seg[0] === 'balju') track('balju', sub(1));
    else if (seg[0] === 'ceo') track('ceo', sub(1));
    // 입력 화면과 결과 화면을 따로 센다. 예전엔 둘을 합쳐 '입력했다가 결과를 본 사람'을 가를 수 없었다(2026-10-23).
    else if (seg[0] === 'reading') track('reading');
    else if (seg[0] === 'report') track('report');
    // 아래는 2026-09-28 추가 — 여기 없으면 관리자 조회수 화면에 그 화면은 아예 안 나온다
    else if (seg[0] === 'product') track('product', sub(1));
    else if (seg[0] === 'glossary') track('glossary', sub(1));
    else if (seg[0] === 'why') track('why', sub(1));
    else if (seg[0] === 'saju') track('saju', sub(1));
    else if (seg[0] === 'region') track('region', sub(1));
    else if (seg[0] === 'industry') track('industry', sub(1));
    else if (seg[0] === 'taekil') track('taekil', sub(1));
    // 2026-10-28 — 오늘의 투찰 운세, 사업운, 대표가 될 사주일까. 슬러그에 '/' 를 못 쓰니 사업운은 '2027-을목' 처럼 잇는다.
    else if (seg[0] === 'today') track('today', sub(1));
    else if (seg[0] === 'saeobunse') track('saeobunse', [sub(1), sub(2)].filter(Boolean).join('-') || undefined);
    else if (seg[0] === 'sajang') track('sajang');
    else if (['hoesa', 'jari', 'full', 'pricing', 'samples', 'more', 'vault', 'review', 'ritual', 'method', 'guide', 'faq', 'bokchae', 'find', 'contact', 'gosa'].includes(seg[0])) track('tool', seg[0]);
  }, [pathname]);

  return null;
}
