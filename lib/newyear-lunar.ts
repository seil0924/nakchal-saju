import {lunarToSolarKR,solarToLunarKR,ymdKR} from './lunar-kr';
import {relatedSolarDate} from './reading-input';

// 명식 입력 표와 달력의 초하루가 다른 경우에만 대안을 보여 준다.
// 기존 음력 명식은 그대로 둔다. 양력으로 바꾸려면 본인이 날짜를 확인해야 한다.
export function lunarChoice(birth:string,leap=false) {
  const current=relatedSolarDate(birth,'lunar',leap);
  if(!current)return null;
  const [y,m,d]=birth.split('-').map(Number);
  const corrected=lunarToSolarKR(y,m,d,leap);
  const korean=ymdKR(corrected);
  const back=solarToLunarKR(corrected.y,corrected.m,corrected.d);
  // 한국 달력에서 29일까지인 달의 30일을 다음 달 1일로 바꾸지 않는다.
  if(ymdKR(back)!==birth || back.leap!==leap)return {current,korean:null};
  return current===korean?null:{current,korean};
}
