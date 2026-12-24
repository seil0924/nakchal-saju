import type { Metadata } from 'next';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { places } from '@/lib/lucky-places';
import MySpots from './MySpots';
import './spots.css';

const title='개운 명당 지도 · 2027년 명당자리 TOP 5와 내 사주 맞춤 명당';
const description='재물운, 사업운, 계약·낙찰운 등 소원을 고르면 전국 '+places.length+'곳에서 내 사주에 맞는 명당과 가까운 세 곳, 방문일을 찾아드려요. 2027년 명당자리 TOP 5와 맞춤 2위, 3위는 무료이고 맞춤 1위는 열람권으로 엽니다.';
const card={seal:'吉',k:'개운 명당 지도',t:'내 사주에 맞는 곳,\n언제 가면 좋을까?',s:'전국 '+places.length+'곳 · 2027년 명당자리 TOP 5와 내 사주 맞춤 명당'};
export const metadata:Metadata={title,description,alternates:{canonical:'/myeongdang'},
  openGraph:{title,description,url:'https://nakchalsaju.com/myeongdang',locale:'ko_KR',type:'website',siteName:'낙찰사주',images:ogCard(card)},
  twitter:{card:'summary_large_image',title,description,images:[ogCardUrl(card)]}};
export default function SpotsPage(){
  return <div className="app md-page">
    <SiteTop/>
    <main id="main-content" className="md-wrap">
      <MySpots/>
      <footer className="md-end">
        <h2>떠나기 전에</h2>
        <p>명당으로 알려진 곳과 오행의 풍경을 즐길 만한 산책지를 함께 골랐어요. 오행과 방문일 풀이는 전통 명리에서 착안한 참고용이며 행운이나 사업 성과를 보장하지 않아요.</p>
        <p>표시는 장소의 대표 위치입니다. 정확한 위치는 저장하지 않으며 지도 제공자에게는 표시 영역이 전달됩니다. 실제 입구, 이용료, 운영 시간과 기상·탐방 통제를 확인하세요. 기도처에서는 조용히 머물고 바위와 돌탑은 눈으로만 감상해 주세요.</p>
        <p>장소 선정 참고 · <a href="https://luckyspots.netlify.app/" target="_blank" rel="noopener noreferrer">주말토리 전국 개운 명당</a>　좌표 · 장소별 위키백과 문서</p>
      </footer>
    </main>
  </div>;
}
