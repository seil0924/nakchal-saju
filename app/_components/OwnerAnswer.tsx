import {stageNames} from '@/lib/owner-stage';
import type { PaidPreview } from '@/lib/paid-preview';
import type { Focus } from '@/lib/reading-focus';
import { LuckyCoin } from './TigerMotion';
import './owner-answer.css';

// 서버가 공개한 한 대목만 보여 준다. 결제 후에는 원래 장의 전문으로 대체된다.
export function firstAnswer(preview?: PaidPreview | null, focus?: Focus | null) {
  if (!preview || preview.cat !== 'daepyo' || focus?.open) return null;
  if (focus && focus.mk !== preview.sectionMk) return null;
  return preview;
}

export default function OwnerAnswer({ preview, focus }: { preview: PaidPreview; focus?: Focus | null }) {
  return <section className="owner-answer no-print" id="owner-answer" aria-labelledby="owner-answer-title">
    <span><LuckyCoin /> {preview.ownerStage?stageNames[preview.ownerStage]:'내 풀이 한 대목'} · 무료</span>
    <h2 id="owner-answer-title">{focus?.question ?? preview.question}</h2>
    {preview.fortune ? <><p>{preview.fortune.body}</p><p>{preview.fortune.detail}</p></> :
      <p><b>{preview.excerptTitle}</b>{preview.excerpt}</p>}
    <a href="#paid-reading-preview">{preview.advice ? '내게 맞는 제안과 유료 풀이 보기 ↓' : '유료 리포트에는 무엇이 더 있나요? ↓'}</a>
  </section>;
}
