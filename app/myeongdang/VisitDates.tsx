import {dayThemes} from '@/lib/lucky-timing';
import {fillPhrase} from '@/lib/lucky-voice';
import {visitQuestion} from '@/lib/lucky-month';
import type {VisitDay} from '@/lib/lucky-calendar';
import type {Wish} from '@/lib/lucky-guides';

export const visitLabel=(d:VisitDay)=>Number(d.ymd.slice(5,7))+'월 '+Number(d.ymd.slice(8))+'일 ('+d.dow+')';
function fit(day:VisitDay){
  const match=day.wishMatch&&day.placeMatch?'소원과 풍경 모두에':day.wishMatch?'내 소원에':day.placeMatch?'이곳 풍경에':'';
  if(!match)return '';
  const meaning=dayThemes[day.theme];
  return '이날은 ‘'+meaning+'’'+fillPhrase('@이',meaning).slice(-1)+' '+match+' 잘 맞아요.';
}
export function DayReading({day,monthly}:{day:VisitDay;monthly?:Wish}){
  const line=fit(day);
  return <div className="md-day-reading">
    <div className="md-day-theme"><b>{day.heading}</b>{line&&<span>{line}</span>}</div>
    <div className="md-day-reason">{day.reason}</div>
    <div className="md-day-scene">{day.scene}</div>
    <div className="md-day-prompt">{monthly?visitQuestion(monthly,day.ymd):day.question}</div>
  </div>;
}

export function ShortDates({days}:{days:VisitDay[]}){
  return <ul className="md-short-dates">{days.map(day=><li key={day.ymd}>
    <time dateTime={day.ymd}>{day.ymd.replace(/-/g,'.')} ({day.dow})</time>
    <span>{day.ganji}</span>
    <DayReading day={day}/>
  </li>)}</ul>;
}

export function YearDates({days,wish,next}:{days:VisitDay[];wish:Wish;next?:VisitDay}){
  return <ul className="md-year">{days.map(day=><li key={day.ymd} data-next={day===next}>
    <time dateTime={day.ymd}>{visitLabel(day)}</time><span>{day.ganji}</span>
    <DayReading day={day} monthly={wish}/>
  </li>)}</ul>;
}
