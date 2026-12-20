import {describe,expect,it} from 'vitest';
import {lunarChoice} from '../newyear-lunar';

describe('신년 사업운의 음력 생일 확인',()=>{
  it('양력 날짜가 하루 다른 달에는 두 날짜를 모두 보인다',()=>{
    expect(lunarChoice('1997-01-01')).toEqual({current:'1997-02-07',korean:'1997-02-08'});
    expect(lunarChoice('1949-03-20')).toEqual({current:'1949-04-17',korean:'1949-04-18'});
  });
  it('한국 달력에 없는 말일은 다음 달 초하루로 안내하지 않는다',()=>{
    expect(lunarChoice('1970-06-30')).toEqual({current:'1970-08-01',korean:null});
  });
  it('일치하는 평달·윤달이나 작성 도중의 입력에는 안내를 띄우지 않는다',()=>{
    expect(lunarChoice('2020-01-01')).toBeNull();
    expect(lunarChoice('2023-02-01',true)).toBeNull();
    expect(lunarChoice('1997-01-01',true)).toBeNull();
    expect(lunarChoice('')).toBeNull();
  });
});
