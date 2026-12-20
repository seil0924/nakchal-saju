import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import BossCard from '@/app/_components/BossCard';
import TigerHeader from '@/app/_components/TigerHeader';
import {stories,storyFor} from '@/lib/tiger-stories';
import {publicPassages} from '@/lib/owner-consult';
import {TYCOONS} from '@/lib/tycoon';
import '../../home6.css';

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
      <nav className="ts-more" aria-label="다른 고민별 무료 풀이">
        <Link href="/#card">다른 고민도 무료로 보기</Link>
        <Link href="/pricing">무료·유료 이용 안내</Link>
      </nav>
    </main>
  </div>;
}
