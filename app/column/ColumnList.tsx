'use client';

import Link from 'next/link';
import { useState } from 'react';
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

export default function ColumnList({posts}:{posts:Item[]}) {
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState(0);
  const terms=query.trim().toLowerCase().split(/\s+/);
  const matches=posts.filter(p=>{
    const text=[p.title,...p.tags,p.description].join(' ').toLowerCase();
    return filters[group][1].test(text) && terms.every(t=>text.includes(t));
  });
  return <>
    <div className="column-find" role="search" aria-label="칼럼 찾기">
      <label htmlFor="column-query">어떤 고민이 있으세요?</label>
      <input type="search" id="column-query" value={query} onChange={e=>setQuery(e.target.value)} placeholder="계약운, 단골, 무토 등으로 찾기"/>
      <div>{filters.map(([name],i)=><button key={name} type="button" aria-pressed={i===group} onClick={()=>setGroup(i)}>{name}</button>)}</div>
      <p role="status">{matches.length ? `최근 글부터 ${matches.length}편` : '맞는 글이 없어요. 다른 단어로 찾아보세요.'}</p>
      {!matches.length&&<button type="button" onClick={()=>{setQuery('');setGroup(0);}}>전체 글 다시 보기</button>}
    </div>
    <ul className="collist">
      {matches.map(p=>(
        <li key={p.slug} className="colcard">
          <Link prefetch={false} href={`/column/${p.slug}`}>
            <div className="colmeta"><time dateTime={p.publishedAt}>{p.publishedAt.slice(0,10).replace(/-/g,'. ')}{p.publishedAt.slice(11,16)!=='00:00' && ' · '+p.publishedAt.slice(11,16)}</time> · {p.readingMin}분</div>
            <h2>{p.title}</h2>
            <p>{p.description}</p>
          </Link>
        </li>
      ))}
    </ul>
  </>;
}
