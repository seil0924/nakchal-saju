import {lunarChoice} from '@/lib/newyear-lunar';
import {kstYmd} from '@/lib/kst';
import styles from './NewYearLunar.module.css';

const format=(date:string)=>date.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1년 $2월 $3일');

export default function NewYearLunar({birth,leap,choose}:{birth:string;leap:boolean;choose:(birth:string)=>void}){
  const choice=lunarChoice(birth,leap);
  if(!choice)return null;
  const {current,korean}=choice;
  return <aside className={styles.notice} aria-label="음력 생일 확인" role="status">
    <strong>양력 생일을 확인해 주세요</strong>
    <p>이 풀이의 음력표로는 {format(current)}입니다. {korean
      ? '한국 달력에서는 '+format(korean)+'로 하루 차이가 나서 일주가 달라집니다.'
      : '한국 달력에는 이 음력 날짜가 없어요. 생일을 양력으로 다시 입력해 주세요.'}</p>
    {korean && korean<=kstYmd() && <button type="button" onClick={()=>choose(korean)}>양력 {format(korean)}로 바꾸기</button>}
  </aside>;
}
