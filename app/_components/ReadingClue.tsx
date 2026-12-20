import type {PaidPreview} from '@/lib/paid-preview';
import './reading-clue.css';

export default function ReadingClue({timing}:{timing:PaidPreview['timing']}) {
  if (!timing) return null;
  return <div className="reading-clue">
    <strong>{timing.headline}</strong>
    <p>{timing.detail}</p>
  </div>;
}
