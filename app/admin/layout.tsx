import './admin.css';
import { redirect } from 'next/navigation';
import { authEnabled, isAdmin } from '@/lib/supabase/server';
import AdminSidebar from './AdminSidebar';
import MarkOperator from './MarkOperator';

// 정적으로 굳으면 빌드 때 한 번 검사하고 끝이라, 로그인 없이도 열린다. 매 요청 검사하도록 못을 박는다.
export const dynamic = 'force-dynamic';

export const metadata = { title: '관리자 · 낙찰사주' };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // DB 가 붙은 환경에서는 관리자만 접근. 관리자 열쇠(ADMIN_KEY) 입력 화면으로 보낸다 (2026-12-09)
  if (authEnabled() && !(await isAdmin())) redirect('/admin-login');
  return (
    <div className="adminroot">
      <MarkOperator />
      <AdminSidebar />
      <div className="amain">{children}</div>
    </div>
  );
}
