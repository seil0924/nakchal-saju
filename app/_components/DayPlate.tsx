// 오늘의 간지는 한 쌍으로 표기하고 오행과 동물은 한글로 풀이한다.
import Link from 'next/link';
import { GAN, ZHI, GAN_EL } from '@/lib/manse-core';
import { solarToLunarKR } from '@/lib/lunar-kr';
import { GAN_KO, ZHI_KO } from '@/lib/siksin';
import { dayPillar } from '@/lib/fortune';
import { ANIMALS } from '@/lib/zodiac';
import { josa } from '@/lib/josa';

const EL_WORD = ['나무', '불', '흙', '쇠', '물'];
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export default function DayPlate({ ymd, href = '/fortune/today', cta = '오늘의 운세 보기' }: { ymd: string; href?: string; cta?: string }) {
  const [y, m, d] = ymd.split('-').map(Number);
  const p = dayPillar(ymd);
  const lunar = solarToLunarKR(y, m, d);
  const dow = DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const g = GAN_KO[p.gan], z = ZHI_KO[p.zhi];
  return <>
    <div className="calendar-line">
      <h2 className="h6-h">오늘의 일진</h2>
      <span>음력 {lunar.leap ? '윤' : ''}{lunar.m}월 {lunar.d}일</span>
    </div>
    <Link href={href} className="dplate" aria-label={`오늘 ${m}월 ${d}일 ${dow}요일은 ${g}${z}일입니다. ${cta}`}>
      <span className="dplate-t" aria-hidden="true">
        <b>{GAN[p.gan]}</b>
        <b>{ZHI[p.zhi]}</b>
      </span>
      <span className="dplate-x">
        <small>{m}월 {d}일 {dow}요일</small>
        <strong>{g}{z}일</strong>
        <em>천간 {g}{josa(g, '은')} {EL_WORD[GAN_EL[p.gan]]}, 지지 {z}{josa(z, '는')} {ANIMALS[p.zhi]}입니다</em>
      </span>
      <span className="dplate-go">{cta}</span>
    </Link>
  </>;
}
