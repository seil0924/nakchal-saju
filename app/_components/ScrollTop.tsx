'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { viewFor } from '@/lib/view-routes';
import { listenForClicks, recordVisit } from '@/lib/visit-client';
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
    if (!pathname || document.querySelector('[data-no-view]')) return;
    const view = viewFor(pathname);
    if (view) {
      void track(view.kind, view.slug);
      recordVisit(view);
      return listenForClicks();
    }
  }, [pathname]);

  return null;
}
