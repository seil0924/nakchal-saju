// GET /api/og — 페이지별 제목과 도장을 담는 링크 미리보기
import { ImageResponse } from 'next/og';
import { shareArt, shortLine } from './art';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const seal = shortLine(p.get('seal') || '福', 3);
  const kicker = shortLine(p.get('k') || '사장님의 사업 운세', 26);
  const title = (p.get('t') || '사장님,\n올해 사업은 어떨까요?').replace(/<br\/?>/g, '\n');
  const lines = title.split('\n').filter(Boolean).slice(0, 2).map(line => shortLine(line, 30));
  const sub = shortLine(p.get('s') || '사업운 · 금전운 · 계약운 · 동업운 무료 풀이', 38);
  const { fonts, tiger } = await shareArt();
  const size = Math.min(90, Math.floor(675 / Math.max(1, ...lines.map(line => line.length))));
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#f1f6fb', color: '#182333', padding: 62, fontFamily: 'Jua, Noto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
        <div style={{ color: '#103f72', fontSize: 54 }}>낙찰사주</div>
        <div style={{ fontSize: 29 }}>{kicker}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 680, height: 245, fontSize: Math.max(39, size), lineHeight: 1.18 }}>
        {lines.map((line, i) => <div key={i} style={{ display: 'flex', wordBreak: 'break-all' }}>{line}</div>)}
      </div>
      <img alt="" src={tiger} width={380} height={380} style={{ position: 'absolute', top: 53, right: 62, borderRadius: 190 }} />
      <div style={{ display: 'flex', alignItems: 'center', marginTop: 25, background: '#ffffff', borderRadius: 30, padding: 18, gap: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#bc3616', color: '#ffffff', fontFamily: 'Noto, Jua', fontSize: 30, minWidth: 58, height: 58, padding: '0 10px', borderRadius: 16 }}>{seal}</div>
        <div style={{ fontSize: sub.length > 30 ? 24 : 32 }}>{sub}</div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts },
  );
}
