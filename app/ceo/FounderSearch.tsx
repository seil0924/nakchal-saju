import { useState } from 'react';
import { searchFounders, type FounderDirectory } from '@/lib/founder-search';

export default function FounderSearch({ directory, choose, result }: {
  directory: FounderDirectory; choose: (slug:string)=>void; result?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(8);
  const matches = searchFounders(directory, query);
  return <details className="tw-search">
    <summary>{result ? '다른 사업가와 직접 비교하기' : '궁금한 사업가를 먼저 고를까요?'}</summary>
    <p>{result ? '이름을 누르면 방금 쓴 생년월일로 바로 비교해요.' : '한 명을 고르면 그 사람과의 공통점과 가장 닮은 세 명을 함께 볼 수 있어요.'}</p>
    <label>이름이나 회사로 찾기
      <input type="search" autoComplete="off" value={query} placeholder="예) 정주영, Apple" onChange={e => { setQuery(e.target.value); setLimit(8); }} />
    </label>
    <small role="status">{matches.length ? matches.length+'명 · 가나다순' : '일치하는 사업가가 없어요. 이름의 일부로 찾아보세요.'}</small>
    {matches.length > 0 && <ul key={query}>{matches.slice(0,limit).map(([slug,item]) =>
      <li key={slug}><button type="button" onClick={() => choose(slug)}>
        <span><b>{item.name}</b><small>{item.company}</small></span>
        <span>{result ? '비교' : '선택'} →</span>
      </button></li>
    )}
      {matches.length > limit && <li><button type="button" onClick={e => {
        const list = e.currentTarget.closest('ul');
        setLimit(limit+8);
        requestAnimationFrame(() => list?.querySelectorAll('button')[limit]?.focus());
      }}>다음 {Math.min(matches.length-limit,8)}명 더 보기 ↓</button></li>}
    </ul>}
  </details>;
}
