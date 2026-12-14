import type { Metadata } from 'next';
const title = '내 사주와 닮은 사업가 3명은?';
const description = '국내외 사업가 111명과 내 사주를 여섯 가지 항목으로 비교해 보세요. 생년월일만 입력하면 닮은 사업가 3명과 공통점을 무료로 확인할 수 있어요.';
const image = '/og-ceo.png?v=tiger';

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: '/ceo' },
  openGraph: {
    title: title + ' · 낙찰사주', description,
    type: 'website', locale: 'ko_KR', siteName: '낙찰사주',
    images: [{ url: image, width: 1200, height: 630, alt: title }],
  },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
};

export default function CeoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
