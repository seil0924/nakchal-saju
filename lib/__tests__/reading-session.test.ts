import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {readingYearParam,readingForYear,receiptPath} from '../reading-session';
import {getTok,setTok} from '../rtok';

describe('연도 전환과 결제 후 돌아오기',()=>{
  beforeEach(()=>{
    const items=new Map<string,string>();
    const storage={getItem:(k:string)=>items.get(k)??null,setItem:(k:string,v:string)=>items.set(k,v)};
    vi.stubGlobal('window',{});
    vi.stubGlobal('localStorage',storage);
    vi.stubGlobal('sessionStorage',storage);
  });
  afterEach(()=>vi.unstubAllGlobals());
  const report={reportId:'r1',selYear:2028,level:2,mine:true,sections:[{}]};
  const url=new URL('https://test.invalid/report/r1?paid=1&t=key&source=app#book');
  it('이미 보관된 키와 확인 완료 표시만 제거한다',()=>{
    expect(receiptPath(url,'r1','key',true)).toBe('/report/r1?source=app#book');
    expect(receiptPath(url,'r1',null,true)).toBe('/report/r1?t=key&source=app#book');
    expect(receiptPath(url,'r1','wrong',false)).toBe('/report/r1?paid=1&t=key&source=app#book');
    expect(receiptPath(url,'r2','key',true)).toBeUndefined();
    const cancelled=new URL('/report/r1?paid=0&why=cancelled&t=key',url);
    expect(receiptPath(cancelled,'r1','key',false)).toBe('/report/r1?paid=0&why=cancelled');
  });
  it('연도 선택을 그 풀이에서만 복원한다',async()=>{
    const fetch=vi.fn().mockResolvedValue(Response.json(report));
    vi.stubGlobal('fetch',fetch);
    const result=await readingForYear('r1',2028,'key',2);
    expect(result.selYear).toBe(2028);
    expect(readingYearParam('r1')).toBe('&year=2028');
    expect(readingYearParam('r2')).toBe('');
  });
  it.each([{mine:false},{reportId:'r2'},{selYear:2029},{level:0},{sections:[]}])('잘못된 본문으로 열람 중인 풀이를 바꾸지 않는다 (%j)',async change=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({...report,...change})));
    await expect(readingForYear('r1',2028,'key',2)).rejects.toThrow();
    expect(readingYearParam('r1')).toBe('');
  });
  it('저장 공간에 잘못된 값이 있어도 다시 보관한다',()=>{
    for(const value of ['null','[]','1','{"r1":32}']){
      localStorage.setItem('nk_rtok_v1::guest',value);
      expect(getTok('r1')).toBeNull();
      setTok('r1','key');
      expect(getTok('r1')).toBe('key');
    }
  });
});
