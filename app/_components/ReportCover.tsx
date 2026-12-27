import type { CatKey } from '@/lib/report-categories';
import './report-cover.css';

const editions={
  daepyo:['navy','smile'], decade:['pine','growth'], duo:['wine','team'], gunghap:['plum','consult'],
  newyear:['wine','red-sheep'], annual:['navy','timing'], strategy:['pine','smile'],
  calendar:['pine','timing'],calendar_year:['plum','timing'],daeun:['navy','growth'],
  ijeon:['wine','house'],top1:['pine','cloud'],sajeong:['navy','consult'],
  bigyo:['wine','think'],balju:['pine','house'],pass:['plum','house'],
} as const;

export default function ReportCover({item}:{item?:CatKey|'pass'|'top1'|null}){
  const [ink,picture]=editions[item??'daepyo']??editions.daepyo;
  return <span className="fortune-book" aria-hidden="true" data-cloth={ink}>
    <i>낙찰사주</i>
    <img src={'/tiger/'+picture+(picture==='red-sheep'?'.svg':'.webp')} alt="" width="96" height="64" loading="lazy"/>
  </span>;
}
