export type MascotArt =
  | 'welcome' | 'think' | 'milestone' | 'opportunity' | 'crossroad'
  | 'growth' | 'client' | 'office' | 'timing' | 'consult' | 'team' | 'safe' | 'season';

const SCENES: Record<MascotArt, [string, string]> = {
  welcome: ['cloud', '구름 위에서 맞이하는 복호랑이'],
  think: ['think', '돋보기로 두루마리를 읽는 복호랑이'],
  milestone: ['luck', '금빛 엽전을 든 복호랑이'],
  opportunity: ['think', '돋보기로 두루마리를 읽는 복호랑이'],
  crossroad: ['cloud', '구름 위의 복호랑이와 까치'],
  growth: ['growth', '엽전이 열린 나무를 기르는 복호랑이'],
  client: ['house', '한옥 옆의 복호랑이'],
  office: ['house', '한옥 옆의 복호랑이'],
  timing: ['timing', '달력을 가리키는 복호랑이'],
  consult: ['consult', '붓으로 풀이를 적는 복호랑이'],
  team: ['team', '감을 나누는 복호랑이와 까치'],
  safe: ['cloud', '구름 위의 복호랑이와 까치'],
  season: ['timing', '달력을 가리키는 복호랑이'],
};

export default function Mascot({ art, width = 360, className = '', decorative = false, eager = false }: {
  art: MascotArt; width?: number; className?: string; decorative?: boolean; eager?: boolean;
}) {
  return (
    <img
      className={'mascot' + (className ? ' ' + className : '')}
      src={`/tiger/${SCENES[art][0]}.webp`}
      width={width}
      height={Math.round(width * 2 / 3)}
      alt={decorative ? '' : SCENES[art][1]}
      aria-hidden={decorative || undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

// 같은 상품은 소개, 정보 입력, 결제 후 리포트까지 같은 장면으로 표시한다.
export function ReadingArt({ category, className = '' }: { category?: string | null; className?: string }) {
  const art: MascotArt = category === 'gunghap' || category === 'duo' ? 'team'
    : category === 'annual' || category === 'decade' || category === 'newyear' ? 'timing'
    : category === 'strategy' ? 'consult'
    : category === 'balju' ? 'client'
    : category === 'daeun' ? 'growth'
    : category === 'sajeong' || category === 'bigyo' ? 'think'
    : category?.startsWith('calendar') ? 'timing'
    : category === 'daepyo' ? 'milestone' : 'consult';
  return <Mascot className={'tiger-art ' + className} art={art} width={156} decorative eager />;
}
