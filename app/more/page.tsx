// 19 · 더보기 (서버 컴포넌트) — 쿠키로 로그인 상태를 먼저 읽어 첫 페인트에 버튼 표시
import { authEnabled, currentUserRole } from '@/lib/supabase/server';
import MoreClient from './MoreClient';

export const dynamic = 'force-dynamic'; // 매 요청 쿠키를 읽어야 하므로 정적화 금지

// 제목이 없어서 홈과 똑같이 나갔다 — 구글이 홈의 사본으로 볼 여지를 열어 둔 셈이다.
export const metadata = {
  title: '전체 메뉴',
  description: '대표 사주 10년, 한 해 사업운, 사업 택일 달력과 발주처 궁합 등 여덟 가지 풀이와 대표 세트, 무료 도구를 살펴보세요.',
  alternates: { canonical: '/more' },
};

export default async function More() {
  let initial: { loggedIn: boolean; email?: string; name?: string } = { loggedIn: false };
  if (authEnabled()) {
    try {
      const { user, profile } = (await currentUserRole()) as any;
      if (user) initial = { loggedIn: true, email: profile?.email ?? user.email ?? '', name: profile?.name ?? '' };
    } catch { /* 미인증 처리 */ }
  }
  return <MoreClient initial={initial} />;
}
