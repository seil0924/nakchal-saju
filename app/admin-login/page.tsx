// 관리자 열쇠 입력 (2026-12-09). 회원 로그인을 걷어낸 뒤 관리자 화면만 이걸로 연다(lib/admin-key).
export const metadata = { title: '관리자 확인', robots: { index: false, follow: false } };

export default function AdminLogin({ searchParams }: { searchParams: { e?: string } }) {
  return (
    <main style={{ maxWidth: 360, margin: '80px auto', padding: '0 20px' }}>
      <h1 style={{ fontSize: 20, marginBottom: 16 }}>관리자 확인</h1>
      <form method="post" action="/api/admin-login">
        <label htmlFor="k" style={{ display: 'block', marginBottom: 8 }}>관리자 열쇠</label>
        <input id="k" name="key" type="password" autoComplete="current-password" required style={{ width: '100%', padding: 10, fontSize: 16 }} />
        {searchParams?.e && <p style={{ color: '#b3382c', marginTop: 8 }}>열쇠가 맞지 않아요.</p>}
        <button type="submit" style={{ marginTop: 12, width: '100%', padding: 12, fontSize: 16 }}>들어가기</button>
      </form>
    </main>
  );
}
