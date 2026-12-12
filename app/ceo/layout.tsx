import type { Metadata } from 'next';
import { ogCard } from '@/lib/og';

export const metadata: Metadata = {
  title: '내 사주와 닮은 사업가 3명은?',
  description: '생년월일로 보는 무료 테스트. 잡스·록펠러·샤넬 등 국내외 거장 111인 중 당신의 사주와 닮은 사업가 세 명을 무료로 찾아 드립니다.',
  alternates: { canonical: '/ceo' },
  openGraph: {
    title: '내 사주와 닮은 사업가 3명은? · 낙찰사주',
    description: '국내외 거장 111인 중, 당신의 사주와 가장 닮은 대표는 누구일까요?',
    type: 'website', locale: 'ko_KR', siteName: '낙찰사주',
    images: ogCard({ seal: '鏡', k: '鏡 · 닮은 사주', t: '내 사주와 닮은 사업가 3명은?', s: '거장 111인 × 내 사주 · 6가지 항목 무료 비교' }),
  },
};

export default function CeoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
