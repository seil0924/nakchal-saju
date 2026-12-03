import type { Metadata } from 'next';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import BusinessReading from './BusinessReading';
import './business.css';

const title = '대표님 사업운 한 장';
const description = '생년월일로 대표님의 강점과 조심할 점, 사업 흐름을 무료로 살펴보세요. 입찰 담당자도 대표님께 풀이를 공유하거나 인쇄할 수 있습니다.';
const card = { seal: '業', k: '대표 사업운', t: title, s: '사업 흐름 · 공동도급 · 계약 일정' };
export const metadata: Metadata = {
  title, description, alternates: { canonical: '/business' },
  openGraph: { title: title + ' | 낙찰사주', description, url: '/business', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(card) },
  twitter: { card: 'summary_large_image', title, description, images: [ogCardUrl(card)] },
};
export default function BusinessPage() {
  return <div className="app business-page"><SiteTop /><BusinessReading /></div>;
}
