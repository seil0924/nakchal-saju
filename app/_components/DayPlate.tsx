// 오늘 일진 패(2026-12-09 디자인 정리). 낙찰사주의 얼굴이다.
// 천간과 지지 두 글자를 그 글자의 오행 색 칸에 담는다. 결과 화면의 명식 칸과 같은 색이라 첫 화면에서 결과로 이어진다.
// 색은 오행에서만 나온다: 木 초록, 火 빨강, 土 황토, 金 회색, 水 파랑.
import Link from 'next/link';
import { GAN, ZHI, GAN_EL, ZHI_EL, EL_HEX } from '@/lib/manse-core';
import { GAN_KO, ZHI_KO } from '@/lib/siksin';
import { dayPillar } from '@/lib/fortune';
import { ANIMALS } from '@/lib/zodiac';
import { josa } from '@/lib/josa';

const EL_WORD = ['나무', '불', '흙', '쇠', '물'];
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export default function DayPlate({ ymd, href = '/fortune/today', cta = '오늘의 운세 보기' }: { ymd: string; href?: string; cta?: string }) {
  const [y, m, d] = ymd.split('-').map(Number);
  const p = dayPillar(ymd);
  const dow = DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const g = GAN_KO[p.gan], z = ZHI_KO[p.zhi];
  return (
    <Link href={href} className="dplate" aria-label={`오늘 ${m}월 ${d}일 ${dow}요일은 ${g}${z}일입니다. ${cta}`}>
      <span className="dplate-t" aria-hidden="true">
        <b style={{ background: EL_HEX[GAN_EL[p.gan]] }}>{GAN[p.gan]}</b>
        <b style={{ background: EL_HEX[ZHI_EL[p.zhi]] }}>{ZHI[p.zhi]}</b>
      </span>
      <span className="dplate-x">
        <small>{m}월 {d}일 {dow}요일</small>
        <strong>오늘은 {g}{z}일</strong>
        <em>천간 {g}{josa(g, '은')} {EL_WORD[GAN_EL[p.gan]]}, 지지 {z}{josa(z, '는')} {ANIMALS[p.zhi]}입니다</em>
      </span>
      <span className="dplate-go">{cta}</span>
    </Link>
  );
}
