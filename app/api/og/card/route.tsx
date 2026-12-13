// 익명 결과 카드. 이름, 생일, 입찰명은 받지 않는다.
import { ImageResponse } from 'next/og';
import { shareArt, shortLine } from '../art';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const score = shortLine(p.get('score') || '', 8);
  const unit = score ? shortLine(p.get('unit') ?? '점', 5) : '';
  const type = shortLine(p.get('type') || '오늘의 투찰 신호', 24);
  const note = shortLine(p.get('note') || '큰 건 앞에서 조급해질 때, 오늘 흐름부터.', 60);
  const accent = p.get('up') === '1' ? '#103f72' : '#b83516';
  const { fonts, tiger } = await shareArt();
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f1f6fb', color: '#182333', padding: 60, fontFamily: 'Jua, Noto' }}>
      <div style={{ color: '#103f72', fontSize: 60, marginBottom: 24 }}>낙찰사주</div>
      <img alt="" src={tiger} width={285} height={285} style={{ borderRadius: 150 }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#ffffff', borderRadius: 56, padding: '32px 48px', marginTop: 30, width: '100%', height: 460, textAlign: 'center' }}>
        <div style={{ fontSize: type.length > 17 ? 38 : 50 }}>{type}</div>
        {score && <div style={{ display: 'flex', alignItems: 'baseline', color: accent, fontSize: score.length > 5 ? 80 : 124, marginTop: 24 }}>
          {score}<span style={{ fontSize: 44, marginLeft: 6 }}>{unit}</span>
        </div>}
        <div style={{ fontSize: 36, marginTop: 20, lineHeight: 1.35, wordBreak: 'break-all' }}>{note}</div>
      </div>
      <div style={{ fontSize: 30, marginTop: 36 }}>nakchalsaju.com · 명리 기반 참고 정보</div>
    </div>,
    { width: 1080, height: 1080, fonts },
  );
}
