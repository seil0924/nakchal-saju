import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {attachMonth,readPosition,selectedMonth} from '../book-position';
import {scopedKey} from '../scope';

beforeEach(()=>{
  vi.stubGlobal("window",{});
  for(const store of ['sessionStorage','localStorage']){
    const data=new Map<string,string>();
    vi.stubGlobal(store,{
      setItem:(k:string,v:string)=>data.set(k,v),
      getItem:(k:string)=>data.get(k)??null,
      removeItem:(k:string)=>data.delete(k),
    });
  }
});
afterEach(()=>{vi.unstubAllGlobals();});

it('이어 읽기는 해당 풀이의 올바른 쪽만 복원한다',()=>{
  const key=scopedKey('nk_page_a');
  for(const value of ['{','null','{"page":0,"total":3,"at":4}','{"page":5,"total":4,"at":4}']){
    localStorage.setItem(key,value);
    expect(readPosition('a')).toBeNull();
  }
  const bookmark={page:2,total:3,at:10};
  localStorage.setItem(key,JSON.stringify(bookmark));
  expect(readPosition('a')).toEqual(bookmark);
  expect(readPosition('b')).toBeNull();
});

it('달력에서 선택한 달은 무료 열람 후에도 남고 해당 구매본에서 한 번만 열린다',()=>{
  sessionStorage.setItem('ns:month:2027','2');
  attachMonth('a');
  attachMonth('b');
  expect(selectedMonth('b')).toBeNull();
  expect(selectedMonth('a',false)).toBe('2');
  expect(selectedMonth('a')).toBe('2');
  expect(selectedMonth('a')).toBeNull();
});

it('유효하지 않은 달과 저장소 차단을 처리한다',()=>{
  sessionStorage.setItem('ns:month:2027','13');
  attachMonth('a');
  expect(selectedMonth('a')).toBeNull();
  vi.stubGlobal('sessionStorage',undefined);
  expect(()=>attachMonth('a')).not.toThrow();
  expect(selectedMonth('a')).toBeNull();
});
