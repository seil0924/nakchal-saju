import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {enoughReading,finishedReview,readingProgress,rememberReview} from '../review-progress';
import {sset} from '../scope';
import {listings} from '../offer-menu';

beforeEach(()=>{
  vi.useFakeTimers();
  vi.stubGlobal('window',{});
  vi.stubGlobal('document',{cookie:'',hidden:false});
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>data.set(k,v),
    removeItem:(k:string)=>data.delete(k),
  });
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

it('처음·저장·부록·같은 쪽 반복은 제외하고 다른 본문 두 쪽 이후 한 번만 권한다',()=>{
  const ready=vi.fn();
  const progress=readingProgress('book',ready);
  progress.visit(0,false);
  progress.visit(5,false);
  vi.advanceTimersByTime(16000);
  progress.visit(2,true);
  progress.visit(2,true);
  expect(ready).not.toHaveBeenCalled();
  progress.visit(3,true);
  progress.visit(4,true);
  expect(ready).toHaveBeenCalledTimes(1);
  expect(enoughReading('book')).toBe(true);
});

it('짧은 책은 화면에서 본문 한 쪽을 15초간 볼 때만 표시하며 중단한 시간은 빼고 센다',()=>{
  const ready=vi.fn();
  const progress=readingProgress('short',ready);
  progress.visit(1,true);
  vi.advanceTimersByTime(14000);
  progress.visit(2,false);
  vi.advanceTimersByTime(30000);
  expect(ready).not.toHaveBeenCalled();
  progress.visit(1,true);
  vi.advanceTimersByTime(15000);
  expect(ready).toHaveBeenCalledTimes(1);
  expect(enoughReading('short')).toBe(true);
});

it('이전 기록은 중간 본문을 읽은 경우만 인정하고 책 첫 쪽과 부록은 제외한다',()=>{
  for(const page of [1,3,5,9,10]){
    sset('nk_page_prior',JSON.stringify({page,total:10,at:1}));
    expect(enoughReading('prior')).toBe(page>=5 && page<10);
  }
});

it('같은 리포트·같은 상품은 다시 권하지 않지만 다른 상품은 제외하지 않는다',()=>{
  rememberReview('a',listings.solo.name);
  expect(finishedReview('a','이전 제목')).toBe(true);
  expect(finishedReview('b',listings.solo.name)).toBe(true);
  expect(finishedReview('c',listings.strategy.name)).toBe(false);
  expect(finishedReview('c',listings.strategy.name,['strategy'])).toBe(true);
  expect(finishedReview('d',listings.annual.name,['strategy'])).toBe(false);
});
