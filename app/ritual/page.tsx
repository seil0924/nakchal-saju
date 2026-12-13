'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';

// 18 · 투찰 직전 리추얼 (부적 · 주문 · 택시 · 경고)
export default function Ritual() {
  const [done, setDone] = useState(false);
  const amuletRef = useRef<HTMLDivElement>(null);

  // 부적을 PNG로 그려 저장 (배경화면용)
  async function saveAmulet() {
    const tiger = new Image();
    tiger.src = '/tiger/luck.webp';
    await Promise.allSettled([document.fonts.load('36px Jua'), tiger.decode()]);
    const w = 600, h = 800;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); if (!x) return;
    x.fillStyle = '#f1f6fb'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#b83516'; x.lineWidth = 5; x.strokeRect(24, 24, w - 48, h - 48);
    x.fillStyle = '#b83516'; x.textAlign = 'center';
    x.font = '700 76px serif'; x.fillText('落 札 大 吉', w / 2, 138);
    if (tiger.naturalWidth) x.drawImage(tiger, 60, 192, 480, 320);
    x.font = '46px Jua, sans-serif'; x.fillText('마음은 차분히, 복은 가득히', w / 2, 610, 500);
    x.font = '38px Jua, sans-serif'; x.fillStyle = '#103f72';
    x.fillText('낙찰사주', w / 2, 720);
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png'); a.download = '낙찰_부적_落札大吉.png'; a.click();
  }

  return (
    <div className="app" style={{ background: 'var(--krds-color-light-gray-5)', minHeight: '100vh' }}>
      <header className="u-top">
        <Link href="/" className="u-back" aria-label="홈으로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></Link>
        <h1>기 모으기</h1>
      </header>

      <div className="tiger-ritual">
        <div className="ritual-paper" ref={amuletRef}>
          <h2>落 札 大 吉</h2>
          <img src="/tiger/luck.webp" width="300" height="200" alt="엽전을 든 복호랑이" />
          <p>마음은 차분히, 복은 가득히</p>
        </div>
        <div className="ritsub">오늘의 부적을 배경화면으로 간직해 보세요.</div>
        <button className="sharebtn" style={{ marginTop: 12 }} onClick={saveAmulet}>부적 이미지 저장</button>

        <div className="card">
          <h2>투찰 전 마지막 확인</h2>
          <p>공고의 마감 시각과 제출할 서류, 정해 둔 금액을 다시 확인해 보세요. 접속 지연에 대비해 여유 있게 마치고, 접수증까지 챙기면 안심할 수 있어요.</p>
        </div>
        <button type="button" className={'donebar' + (done ? ' done' : '')} onClick={() => setDone(true)} disabled={done}>
          {done ? '✓ 오늘도 좋은 소식이 함께하길 바라요' : '기 모으기 완료'}
        </button>

        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <Link href="/reading" style={{ display: 'inline-block', padding: '8px 0', color: 'var(--navy)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', fontWeight: 'var(--krds-font-weight-bold)', textDecoration: 'underline' }}>오늘의 투찰 택일 다시 보기 →</Link>
        </div>
      </div>
    </div>
  );
}
