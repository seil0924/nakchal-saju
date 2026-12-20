// 결제한 리포트에서 고른 세 날짜를 그대로 쓴다. 생일, 이름, 리포트 주소는 내보내지 않는다.
export const purposes=['견적','서명','수금'] as const;
export type Appointment={ymd:string;purpose:typeof purposes[number];off:boolean};

export function appointmentLine({ymd,purpose,off}:Appointment){
  const [y,m,d]=ymd.split('-').map(Number);
  const day='일월화수목금토'[new Date(ymd+'T00:00:00Z').getUTCDay()];
  return {action:purpose+(off?' 준비':''),when:y+'년 '+m+'월 '+d+'일('+day+')',note:off?'휴일 · 연락은 영업일에':''};
}

export function contractCalendar(dates:Appointment[],now=new Date()){
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nakchal Saju//Contract dates//KO','CALSCALE:GREGORIAN'];
  for(const {ymd,purpose,off} of dates){
    // VALUE=DATE는 시간대가 없는 종일 일정이다. DTEND는 다음 날(미포함)이다.
    const end=new Date(ymd+'T00:00:00Z');
    if(!purposes.includes(purpose)||!Number.isFinite(end.getTime())||end.toISOString().slice(0,10)!==ymd)
      throw new Error('일정을 확인해 주세요.');
    end.setUTCDate(end.getUTCDate()+1);
    const day=ymd.replace(/-/g,'');
    lines.push('BEGIN:VEVENT',
      'UID:'+day+'-'+purposes.indexOf(purpose)+'@nakchalsaju.com',
      'DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+day,
      'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replace(/-/g,''),
      'SUMMARY:'+purpose+(off?' 준비 (휴일)':' 일정 검토'),
      off?'DESCRIPTION:휴일에는 먼저 준비만 해 두세요.':'DESCRIPTION:실제 약속한 날짜를 먼저 지켜 주세요.',
      'CLASS:PRIVATE','TRANSP:TRANSPARENT','END:VEVENT');
  }
  return [...lines,'END:VCALENDAR',''].join('\r\n');
}

export function saveContractCalendar(dates:Appointment[]){
  const file=new Blob([contractCalendar(dates)],{type:'text/calendar;charset=utf-8'});
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;
  link.download='contract-'+dates[0].ymd+'.ics';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60_000);
}
