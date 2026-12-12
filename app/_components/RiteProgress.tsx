import { TigerLoader } from './TigerMotion';

export default function RiteProgress({ open, title }: { open: boolean; title: string }) {
  if (!open) return null;
  return <div className="riteov">
    <div className="rite"><TigerLoader match label={title} /></div>
  </div>;
}
