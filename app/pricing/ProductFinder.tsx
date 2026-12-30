'use client';
import Link from 'next/link';
import {useReports} from '@/app/_components/ReadingHistory';
import {choiceLabels,productChoice,type ChoiceKey} from '@/lib/product-choice';
import {won} from '@/lib/constants';

export default function ProductFinder(){
  const saved=useReports()??[];
  return <section id="finder" aria-labelledby="finder-title">
    <h2 id="finder-title">무엇이 가장 궁금하세요?</h2>
    <div className="finder-options">
      {(Object.keys(choiceLabels) as ChoiceKey[]).map(key=>{
        const {label,name,price,href,reopen}=productChoice(key,saved);
        return <div key={key}>
          <Link href={href} prefetch={false}>
            <span>{label}</span>
            <strong>{name} <b>{won(price)}{key==='balju'?'부터':''} →</b></strong>
          </Link>
          {reopen && <Link prefetch={false} href={reopen}>보유 중 · 대상 확인하고 다시 보기 →</Link>}
        </div>;
      })}
    </div>
  </section>;
}
