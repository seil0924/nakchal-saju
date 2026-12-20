import type { Metadata } from 'next';
import { ogCard } from '@/lib/og';

// page.tsx 가 'use client' 라 여기서 metadata 를 낸다.
// 이 페이지도 제목이 홈과 똑같았고 canonical 이 없었다. /balju?q= 로 검색 쿼리가 붙는다.
export const metadata: Metadata = {
  // /product/balju 가 상품 랜딩이고 여기는 발주처를 고르는 목록이다. 제목이 같으면 구글이 둘을 중복으로 본다.
  title: '발주처 찾기 | 설립일과 대표님의 사주 궁합',
  description: '발주처를 골라 대표님의 명리 궁합과 거래 전에 먼저 볼 조건을 무료로 확인하세요. 상세 풀이에서는 가상 거래와 서류, 공식 질의 예시를 봅니다.',
  alternates: { canonical: '/balju' },
  openGraph: {
    title: '발주처 찾기 | 설립일과 대표님의 사주 궁합',
    description: '기관명과 분야로 검색해 기본 궁합과 거래 전에 먼저 볼 조건을 무료로 확인하세요.',
    url: 'https://nakchalsaju.com/balju', type: 'website', locale: 'ko_KR', siteName: '낙찰사주',
    images: ogCard({ seal: '宮', k: '發注處 宮合', t: '어느 발주처와\n궁합을 볼까요?', s: '설립일과 대표님의 사주로 보는 거래 조건' }),
  },
};

export default function BaljuLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

