// /find — 결제한 사주 다시 찾기. 회원가입 없이, 결제 때 넣은 성함·휴대폰 번호로 찾는다(2026-10-23).
import Mascot from '@/app/_components/Mascot';
import type { Metadata } from 'next';
import SiteTop from '@/app/_components/SiteTop';
import FindClient from './FindClient';

export const metadata: Metadata = {
  title: '결제한 사주 다시 찾기',
  description: '결제할 때 입력한 성함과 휴대폰 번호로 구매한 풀이를 다시 찾습니다. 계정으로 구매한 발주처 패스는 해당 계정으로 로그인해 주세요.',
  alternates: { canonical: '/find' },
  robots: { index: false, follow: true },
};

export default function FindPage() {
  return (
    <div className="app">
      <SiteTop />
      <div className="wrap">
        <div className="moon-cover">
          <Mascot className="article-tiger" art="think" width={135} decorative eager />
          <h1 className="ct-h">결제한 사주 다시 찾기</h1>
          <p className="ct-lead">결제할 때 입력한 성함과 휴대폰 번호로 다른 기기에서도 구매한 풀이를 다시 열 수 있어요. 계정으로 산 발주처 패스는 구매한 계정으로 로그인해 주세요.</p>
        </div>
        <FindClient />
      </div>
    </div>
  );
}
