import 'server-only';
import type { PaidPreview } from './paid-preview';
import type { OwnerCycle } from './owner-cycle';
import type { OwnerStage } from './owner-stage';
import { timingPreview } from './timing-preview';

// 어느 무료 진입점에서든 실제 책에서 다룰 같은 시기를 먼저 한 대목 보여 준다.
export function withTiming(preview:PaidPreview|null|undefined, rhythm?:OwnerCycle, focusId?:string, stage?:OwnerStage):PaidPreview|null {
  if (!preview || preview.cat !== 'daepyo' || !rhythm) return preview ?? null;
  return {...preview, timing:timingPreview(rhythm,focusId,stage)};
}
