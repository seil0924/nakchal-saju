'use client';

import { flushSync } from 'react-dom';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PRICE_NEWYEAR, won } from '@/lib/constants';
import styles from './MonthCalendar.module.css';

const KEY = 'ns:month:2027';
const terms = ['소한','입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설'];
type Month = { title:string; from:string; ganjiKo:string; line:string };

function saveMonth(value:number) {
  try { sessionStorage.setItem(KEY,String(value)); } catch { /* 저장 제한 중에도 풀이로 이동 */ }
}

export default function MonthCalendar({months}:{months:Month[]}) {
  const [month,setMonth] = useState(1);
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const value=Number(sessionStorage.getItem(KEY));
      if (Number.isInteger(value) && value>=1 && value<=12) setMonth(value);
    } catch { /* 저장 제한 */ }
  },[]);
  const current=months[month-1];
  const free=month<=2;
  const price=won(PRICE_NEWYEAR);
  const open = (n:number) => {
    saveMonth(n);
    // 대화상자가 열리는 순간부터 새 달의 제목을 읽고 닫기 버튼으로 포커스를 보낸다.
    flushSync(()=>setMonth(n));
    sheet.current?.showModal();
  };
  const start = () => { saveMonth(month); sheet.current?.close(); };
  return <section className={styles.calendar} aria-labelledby="year-months">
    <h2 id="year-months">궁금한 달을 눌러 보세요</h2>
    <div className={styles.grid} role="group" aria-label="2027년 개인 풀이">
      {months.map((m,i)=><button type="button" key={m.from} aria-haspopup="dialog" aria-pressed={month===i+1}
        aria-label={`${i+1}월 · ${i<2?'무료':'유료 목차'} · ${m.title}`} onClick={()=>open(i+1)}>
        {i+1}월{i<2 && <small>무료</small>}
      </button>)}
    </div>
    <p className={styles.hint}>1·2월 무료 · 3~12월 포함 <strong>1회 {price}</strong></p>
    <Link className={styles.start} href="/reading?cat=newyear" onClick={start}>1·2월 무료 풀이 보기 <span aria-hidden="true">→</span></Link>
    <a className={styles.link} href="#ft-years-h">생년월일 없이 일간별로 읽기</a>
    <dialog className={styles.sheet} ref={sheet} aria-labelledby="month-title" onClick={e=>{
      if (e.target===e.currentTarget) sheet.current?.close();
    }}>
      <div key={month} className={styles.sheetBody}>
        <div className={styles.head}>
          <b>2027년 {month}월 · {free?'무료':'유료 목차'}</b>
          <button type="button" onClick={()=>sheet.current?.close()} aria-label="닫기">×</button>
        </div>
        <h2 id="month-title">{current.title}</h2>
        <p>{current.from} {terms[month-1]}부터 {current.ganjiKo}월이 시작돼요. {current.line}</p>
        <p className={styles.scope}>{free?'생년월일을 넣으면 1·2월의 계약과 돈 흐름을 내 사주에 맞춰 무료로 읽을 수 있어요.':`내 사주로 본 ${month}월 풀이는 1년 전체에 포함돼요. 1·2월은 결제 없이 먼저 읽어 보세요.`}</p>
        <Link href="/reading?cat=newyear" className={styles.start} onClick={start}>1·2월 무료 풀이 보기</Link>
        <details>
          <summary>12개월 구매 조건 보기 · {price}</summary>
          <p>한 번 결제하면 3~12월 개인 풀이와 네 분기의 흐름, 계약과 수금 사례가 열려요. 전체 PDF도 저장할 수 있어요. 무료 풀이를 읽은 뒤 구매를 선택하세요.</p>
          <Link className={styles.link} href="/vault" onClick={()=>sheet.current?.close()}>이미 구매한 풀이 찾기</Link>
        </details>
      </div>
    </dialog>
  </section>;
}
