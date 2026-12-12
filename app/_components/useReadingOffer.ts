'use client';

import { useEffect, useState } from 'react';

// 무료 본문을 읽는 중에는 고정 구매 버튼을 두지 않는다.
// 상세 예시와 가격이 담긴 본문 버튼을 지나친 뒤에만 같은 상품을 하단에서 다시 열 수 있다.
export function useReadingOffer(reportId: string | undefined, level: number) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const report = document.getElementById('rep');
    if (!reportId || !report || level >= 2) { setVisible(false); return; }
    const update = () => {
      const offer = report.querySelector('#paid-reading-preview .prp-open, .rd-purchase-action, .readyline + ul + .cta, .tunlock, .tlink');
      setVisible(!!offer && offer.getBoundingClientRect().bottom < 0);
    };
    const observer = new ResizeObserver(update);
    observer.observe(report);
    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
    };
  }, [reportId, level]);
  return visible;
}
