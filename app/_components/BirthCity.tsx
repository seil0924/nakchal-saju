import { KOREAN_CITIES } from '@/lib/korea-city';

export default function BirthCity({ city, onChange }: { city?: string; onChange: (value: string) => void }) {
  return <label className="birth-city">출생지 (선택)
    <select value={city || ''} onChange={e => onChange(e.target.value)}>
      <option value="">한국 기본 경도 127.5°</option>
      {Object.keys(KOREAN_CITIES).map(name => <option key={name}>{name}</option>)}
    </select>
    <small>태어난 도시나 가까운 곳을 고르면 경도에 맞춰 시간을 보정해요.</small>
  </label>;
}
