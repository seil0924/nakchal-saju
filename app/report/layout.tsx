import type { Metadata } from 'next';

// 열람 키가 남는 기기에서도 다음 화면에 보고서의 전체 주소를 전달하지 않는다.
export const metadata: Metadata = { referrer: 'strict-origin', robots: { index:false, follow:false } };
export default function ReportLayout({children}:{children:React.ReactNode}) {
  return children;
}
