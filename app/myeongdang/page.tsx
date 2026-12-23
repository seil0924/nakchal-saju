import type { Metadata } from 'next';
import SiteTop from '@/app/_components/SiteTop';
import { ogCard, ogCardUrl } from '@/lib/og';
import { places } from '@/lib/lucky-places';
import MySpots from './MySpots';
import './spots.css';

const title='개운 명당 지도 · 내 사주에 맞는 장소와 방문일';
const description='생년월일로 오행을 살펴보고 전국 '+places.length+'곳 중 가까운 숲, 사찰, 물가와 방문하기 좋은 날을 무료로 찾아보세요.';
const card={seal:'吉',k:'개운 명당 지도',t:'내 사주에 맞는 곳,\n언제 가면 좋을까?',s:'전국 '+places.length+'곳 · 가까운 명당과 방문일 무료 추천'};
export const metadata:Metadata={title,description,alternates:{canonical:'/myeongdang'},
  openGraph:{title,description,url:'https://nakchalsaju.com/myeongdang',locale:'ko_KR',type:'website',siteName:'낙찰사주',images:ogCard(card)},
  twitter:{card:'summary_large_image',title,description,images:[ogCardUrl(card)]}};
export default function SpotsPage(){
  return <div className="app md-page">
    <SiteTop/>
    <main id="main-content" className="md-wrap">
      <header className="md-head">
        <svg viewBox="0 0 360 160" aria-hidden="true">
          <circle cx="260" cy="54" r="35" fill="#e49260"/>
          <path fill="#b6d2bd" d="M0 150L110 63Q142 42 196 91L228 103L360 22V160H0"/>
          <path fill="#679984" d="M40 160L154 96Q175 82 224 113Q275 83 360 71V160"/>
          <path fill="#356957" d="M0 160Q172 106 263 130Q310 130 360 99V160"/>
          <path fill="#e7eee2" d="M300 126Q177 140 219 148L251 160H128Q143 141 300 126"/>
        </svg>
        <small>전국 {places.length}곳 · 모두 무료</small>
        <h1>개운 명당 지도</h1>
        <p>무슨 소원을 어디서 빌면 좋을까요?<br/>명당마다 깃든 이야기와 내 오행에 맞는 풍경을 찾아보세요.</p>
      </header>
      <MySpots/>
      <footer className="md-end">
        <h2>떠나기 전에</h2>
        <p>명당으로 알려진 곳과 오행의 풍경을 즐길 만한 산책지를 함께 골랐어요. 오행과 방문일 풀이는 전통 명리에서 착안한 참고용이며 행운이나 사업 성과를 보장하지 않아요.</p>
        <p>표시는 장소의 대표 위치입니다. 실제 입구, 이용료, 운영 시간과 기상·탐방 통제를 확인하세요. 기도처에서는 조용히 머물고 바위와 돌탑은 눈으로만 감상해 주세요.</p>
        <p>장소 선정 참고 · <a href="https://luckyspots.netlify.app/" target="_blank" rel="noopener noreferrer">주말토리 전국 개운 명당</a>　좌표 · 장소별 위키백과 문서</p>
      </footer>
    </main>
  </div>;
}
