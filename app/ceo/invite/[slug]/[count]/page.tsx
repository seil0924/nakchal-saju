import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {resolveInvite,founderDirectory} from '@/lib/invite-server';
import {invitation} from '@/lib/invitation';
import {ogCard} from '@/lib/og';
import CeoClient from '../../../CeoClient';

type Props={params:{slug:string;count:string}};
export function generateMetadata({params}:Props):Metadata{
  const match=resolveInvite(params.slug,params.count);
  if(!match)notFound();
  const {title,path}=invitation(match);
  const description='친구와 같은 사업가로 무료 비교하고, 나와 가장 닮은 세 명도 찾아보세요.';
  const images=ogCard({seal:'福',k:'친구와 닮은 사업가 비교',t:match.name+'\n나는 얼마나 닮았을까?',s:'친구는 6개 중 '+match.count+'개 일치 · 내 사주도 무료로 비교하기'});
  return {title,description,robots:{index:false,follow:true},alternates:{canonical:'/ceo'},
    openGraph:{title,description,url:path,type:'website',locale:'ko_KR',siteName:'낙찰사주',images},
    twitter:{card:'summary_large_image',title,description,images:images.map(i=>i.url)}};
}
export default function ChallengePage({params}:Props){
  const invite=resolveInvite(params.slug,params.count);
  if(!invite)notFound();
  return <CeoClient directory={founderDirectory} invite={invite}/>;
}
