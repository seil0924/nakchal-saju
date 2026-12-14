import 'server-only';
import type {Chart} from './engine';
import {TYCOONS,tycoonSlug,matchTycoon} from './tycoon';
import type {Invitation} from './invitation';
import {isCatKey,CAT_INFO} from './report-categories';
import {productPageByKey} from './product-pages';

export function reportInvite(c:Chart,cat?:string):Invitation|undefined{
  if(cat==='daepyo'||cat==='strategy'){
    const {tycoon,count}=matchTycoon(c);
    return {name:tycoon.name,slug:tycoonSlug(tycoon.name),count};
  }
  if(!isCatKey(cat))return;
  const page=productPageByKey(cat)?.slug;
  if(page)return {product:CAT_INFO[cat].name,page};
}

export function resolveInvite(slug:string,count:string){
  if(!/^[0-6]$/.test(count))return null;
  try {slug=decodeURIComponent(slug);} catch {return null;}
  const founder=TYCOONS.find(person=>tycoonSlug(person.name)===slug);
  return founder?{slug,count:Number(count),name:founder.name}:null;
}

export const founderDirectory=Object.fromEntries([...TYCOONS].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(t =>
  [tycoonSlug(t.name),{name:t.name,en:t.en,company:t.co.split(' · ')[0]}]));
