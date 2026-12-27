import {sget,scopedKey} from './scope';

export function readPosition(id:string){
  try{
    const p=JSON.parse(sget('nk_page_'+id)||'null');
    if(p && Number.isInteger(p.page)&&Number.isInteger(p.total)&&p.page>0&&p.page<=p.total&&Number.isFinite(p.at))
      return {page:Number(p.page),total:Number(p.total),at:Number(p.at)};
  }catch{}
  return null;
}

// Bind a calendar choice to this report before the payment redirect.
export function attachMonth(id:string){
  try{
    const value=sessionStorage.getItem('ns:month:2027');
    if(value && /^(?:[1-9]|1[0-2])$/.test(value)){
      sessionStorage.setItem(scopedKey('nk_month_'+id),value);
      sessionStorage.removeItem('ns:month:2027');
    }
  }catch{}
}
export function selectedMonth(id:string, consume=true){
  try{
    const key=scopedKey('nk_month_'+id);
    const value=sessionStorage.getItem(key);
    if(consume && value)sessionStorage.removeItem(key);
    return value;
  }catch{return null;}
}
