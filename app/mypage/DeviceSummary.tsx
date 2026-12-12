'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { listVault } from '@/lib/vault';
import { peopleOf } from '@/lib/people';

export default function DeviceSummary() {
  const [counts, setCounts] = useState<number[]>();
  useEffect(() => {
    function refresh() {
      const vault = listVault();
      setCounts([vault.length, peopleOf('self').length, peopleOf('legal').length]);
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return <section aria-label="이 기기에 저장한 정보">
    <p className="device-heading">이 기기에 저장한 정보</p>
    <div className="mychips">
      {['리포트', '대표 정보', '회사 정보'].map((name, i) =>
        <Link href={i ? '/manse#saved' : '/vault'} className="c" key={name}>
          <div className="k">{name}</div><div className="v">{counts ? counts[i] + '건' : '…'}</div>
        </Link>)}
    </div>
  </section>;
}
