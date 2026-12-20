'use client';
import { useState } from 'react';

export default function LogoutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function logout() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch('/api/auth/signout', { method: 'POST' });
      if (!response.ok || !(await response.json()).ok) throw new Error();
      window.location.replace('/');
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }
  return <>
    <button type="button" onClick={logout} disabled={busy} className={className}
      style={className ? undefined : { color: 'var(--red)', fontWeight: 'var(--krds-font-weight-bold)' }}>
      {busy ? '로그아웃 중' : '로그아웃'}
    </button>
    {failed && <span role="alert">로그아웃을 확인하지 못했습니다. 다시 시도해 주세요.</span>}
  </>;
}
