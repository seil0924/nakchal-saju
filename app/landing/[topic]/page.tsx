import {PRICE_OWNER,PRICE_STRATEGY,PRICE_SOLO,won} from '@/lib/constants';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import BossCard from '@/app/_components/BossCard';
import TigerHeader from '@/app/_components/TigerHeader';
import {stories,storyFor} from '@/lib/tiger-stories';
import {publicPassages} from '@/lib/owner-consult';
import {TYCOONS} from '@/lib/tycoon';
import '../../home6.css';
import './landing.css';

type Props={params:{topic:string}};
export const dynamicParams=false;
export const revalidate=600;
export function generateStaticParams(){
  return stories.flatMap(({topic})=>topic?[{topic}]:[]);
}
export function generateMetadata({params}:Props):Metadata{
  const story=storyFor(params.topic);
  if(!story)notFound();
  const title=story.label+' · '+story.headline;
  return {title,description:story.detail,alternates:{canonical:'/landing/'+params.topic},
    openGraph:{title,description:story.detail,url:'/landing/'+params.topic,images:['/tiger/'+story.image+'.webp']}};
}
export default function Landing({params}:Props){
  const story=storyFor(params.topic);
  if(!story?.topic)notFound();
  return <div className="app home6 ts-landing" id="home">
    <TigerHeader/>
    <main id="main-content" tabIndex={-1}>
      <section className="h6-intro" aria-labelledby="h6-title">
        <h1 id="h6-title" className="tiger-title">{story.label} · {story.headline}</h1>
        <BossCard key={story.topic} landing={story.topic} total={TYCOONS.length} passages={publicPassages()}/>
      </section>
      <details className="ts-scope">
        <summary>무료 풀이와 유료 리포트의 차이</summary>
        <p>{story.label}을 포함해 일곱 가지 기본 풀이를 모두 무료로 읽을 수 있어요.</p>
        <p>일곱 고민의 답과 10년의 재물운을 <Link href="/product/daepyo">대표 사주 10년 {won(PRICE_OWNER)}</Link>에 함께 담았습니다.</p>
        <p>한 해 사업운과 90일 자금 계산표도 필요하다면 <Link href="/product/strategy">대표 세트 1인 {won(PRICE_SOLO)}</Link>을 보세요. 동업자 한 명의 심층 궁합과 공동 실행안까지 읽으려면 동업자 포함 {won(PRICE_STRATEGY)}입니다. 확인된 구성 상품 구매액은 차감합니다.</p>
      </details>
      <nav className="ts-more" aria-label="다른 고민별 무료 풀이">
        <Link href="/#card">다른 고민 고르기</Link>
        <Link href="/pricing">유료 풀이 가격표</Link>
      </nav>
    </main>
  </div>;
}
