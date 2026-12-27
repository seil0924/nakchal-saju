import {PRICE_OWNER,PRICE_STRATEGY,STRATEGY_SEPARATE_TOTAL,won} from '@/lib/constants';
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
        <p>한 분의 일곱 고민과 3년 흐름을 더 깊이 읽으려면 <Link href="/product/daepyo">대표 사주 {won(PRICE_OWNER)}</Link> 한 번이면 됩니다.</p>
        <p>동업자 심층 궁합과 연간 사업운 분석도 함께 본다면 세 상품을 따로 살 때 {won(STRATEGY_SEPARATE_TOTAL)}, <Link href="/product/strategy">종합은 {won(PRICE_STRATEGY)}</Link>입니다. 같은 대상의 단품을 이미 샀다면 구매 기록을 확인해 차감합니다.</p>
      </details>
      <nav className="ts-more" aria-label="다른 고민별 무료 풀이">
        <Link href="/#card">다른 고민 고르기</Link>
        <Link href="/pricing">유료 풀이 가격표</Link>
      </nav>
    </main>
  </div>;
}
