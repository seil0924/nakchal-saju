'use client';

import Link from 'next/link';
import SiteTop from '@/app/_components/SiteTop';
import Mascot from '@/app/_components/Mascot';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="app">
    <SiteTop />
    <main className="wrap tiger-error" id="main-content" tabIndex={-1}>
      <Mascot art="think" width={228} decorative eager />
      <h1>화면을 불러오지 못했어요</h1>
      <p>잠시 후 다시 시도해 주세요. 결제 직후라면 보관함에서 구매한 리포트를 먼저 확인해 주세요.</p>
      <button type="button" onClick={reset} className="go">다시 시도하기</button>
      <Link href="/vault">내 사주 보관함</Link>
      <Link href="/">홈으로</Link>
    </main>
  </div>;
}
