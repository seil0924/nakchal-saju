'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ColumnMeta } from '@/lib/column';

const filters = [
  ['전체', /./],
  ['계약·입찰', /계약|거래처|견적|입찰|낙찰|수주|투찰|발주|공사|공고/],
  ['돈', /금전|재물|재성|편재|정재|매출|정산|통장|잔고|미수|돈|월급|수금/],
  ['사람', /동업|직원|채용|사람|귀인|인복|파트너|공동|궁합|배신|가족/],
  ['사업의 갈림길', /창업|확장|그만|재기|이전|폐업|개업|새로|업종|신사업|전환|대운|불안|마음|버티|번아웃/],
  ['2027년', /2027|정미년/],
] as const;

type Item=Pick<ColumnMeta,'slug'|'publishedAt'|'title'|'description'|'tags'|'readingMin'>;

const perPage=4;

function listUrl(query:string,group:number,page:number){
  const params=new URLSearchParams();
  if(query) params.set('q',query);
  if(group) params.set('topic',String(group));
  if(page>1) params.set('page',String(page));
  return '/column'+(params.size?'?'+params:'');
}

export function ColumnReturn({slug}:{slug:string}){
  const [href,setHref]=useState('/column');
  useEffect(()=>{
    try {
      const previous=JSON.parse(sessionStorage.getItem('column-origin')??'null');
      if(previous?.slug===slug && /^\/column(?:\?|$)/.test(previous.href)) setHref(previous.href);
    } catch { /* 비공개 브라우저에서도 기본 목록은 열립니다. */ }
  },[slug]);
  return <Link href={href}>← 칼럼 목록</Link>;
}

export default function ColumnList({posts}:{posts:Item[]}) {
  const params=useSearchParams();
  const requested=Number(params.get('topic'));
  const group=Number.isInteger(requested) && filters[requested] ? requested : 0;
  const term=(params.get('q')??'').slice(0,100);
  // Keep Korean IME input synchronous while Next reflects replacement URLs.
  const [query,setQuery]=useState(term);
  useEffect(()=>{setQuery(term);},[term]);
  function filter(value:string,index:number){
    setQuery(value);
    history.replaceState(null,'',listUrl(value,index,1));
  }
  const terms=query.trim().toLowerCase().split(/\s+/);
  const matches=posts.filter(p=>{
    const text=[p.title,...p.tags,p.description].join(' ').toLowerCase();
    return filters[group][1].test(text) && terms.every(t=>text.includes(t));
  });
  const pages=Math.max(1,Math.ceil(matches.length/perPage));
  const requestedPage=Number(params.get('page'));
  const page=Number.isInteger(requestedPage)?Math.max(1,Math.min(pages,requestedPage)):1;
  const start=(page-1)*perPage;
  const visible=matches.slice(start,start+perPage);
  function remember(slug:string) {
    try {sessionStorage.setItem('column-origin',JSON.stringify({slug,href:listUrl(query,group,page)}));}
    catch { /* 주소에도 현재 목록 위치가 남습니다. */ }
  }
  return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
        '@context':'https://schema.org', '@type':'CollectionPage', name:'사장님 사주 칼럼',
        url:'https://nakchalsaju.com'+listUrl('',0,query||group?1:page), inLanguage:'ko-KR',
        mainEntity:{'@type':'ItemList',numberOfItems:visible.length,itemListElement:visible.map((p,i)=>({
          '@type':'ListItem',position:i+1,url:'https://nakchalsaju.com/column/'+p.slug,name:p.title,
        }))},
      }).replace(/</g,'\\u003c')}}/>

    <div className="column-find" role="search" aria-label="칼럼 찾기">
      <input type="search" id="column-query" value={query} maxLength={100} aria-label="제목과 내용으로 칼럼 찾기"
        onChange={e=>filter(e.target.value,group)} placeholder="계약운, 단골, 무토 등으로 찾기"/>
      <div>{filters.map(([name],i)=><button key={name} type="button" aria-pressed={i===group} onClick={()=>filter(query,i)}>{name}</button>)}</div>
      <p role="status">{matches.length ? `전체 ${matches.length}편 중 ${start+1}~${Math.min(matches.length,start+perPage)}편` : '맞는 글이 없어요. 다른 단어로 찾아보세요.'}</p>
      {!matches.length&&<button type="button" onClick={()=>filter('',0)}>전체 글 다시 보기</button>}
    </div>
    <ul className="collist">
      {visible.map(p=>(
        <li key={p.slug} className="colcard">
          <Link prefetch={false} href={`/column/${p.slug}`} onClick={()=>remember(p.slug)}>
            <div className="colmeta"><time dateTime={p.publishedAt}>{p.publishedAt.slice(0,10).replace(/-/g,'. ')}{p.publishedAt.slice(11,16)!=='00:00' && ' · '+p.publishedAt.slice(11,16)}</time> · {p.readingMin}분</div>
            <h2>{p.title}</h2>
          </Link>
        </li>
      ))}
    </ul>
    {pages>1&&<nav className="column-pages" aria-label="칼럼 페이지">
      {page>1?<Link href={listUrl(query,group,page-1)} rel="prev" prefetch={false}>← 이전</Link>:<span aria-disabled="true">← 이전</span>}
      <span aria-current="page">{page} / {pages}</span>
      {page<pages?<Link href={listUrl(query,group,page+1)} rel="next" prefetch={false}>다음 →</Link>:<span aria-disabled="true">다음 →</span>}
    </nav>}
  </>;
}
