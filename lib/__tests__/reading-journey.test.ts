import { describe,expect,it } from 'vitest';
import { basicReading } from '../free-reading';
import { annualFocus,months2027,newYear2027,yearScenes } from '../new-year-2027';
import { manseView } from '../manse-view';
import { yearRead } from '../fortune';
import { ILGAN } from '../ilgan';

describe('기본 풀이에서 읽을 수 있는 내용',()=>{
  it('같은 무토라도 월지와 강한 십성에 따라 달라진다',()=>{
    const sample=(birth:string)=>manseView({birth,cal:'solar',leap:false,time:null})!;
    const a=sample('1993-09-24'), b=sample('1993-12-23');
    expect([a.dayMaster.slug,b.dayMaster.slug]).toEqual(['무토','무토']);
    const first=basicReading(a),second=basicReading(b);
    expect(a.interp.monthStar).toBe('상관');
    expect(a.groups[first.group]).toBe(4);
    expect(first.nature).toBe(second.nature);
    expect(first.business).not.toBe(second.business);
    expect(first.contract).toContain('수정 두 번');
    expect(first.contract).not.toBe(second.contract);
  });
  it('모든 일간과 월지에서 설명이 비지 않고 대표 기운이 맞는다',()=>{
    for(let i=0;i<366;i++){
      const birth=new Date(Date.UTC(1988,0,i+1)).toISOString().slice(0,10);
      const v=manseView({birth,cal:'solar',leap:false,time:i%2?'09:20':null})!;
      const r=basicReading(v);
      expect(v.interp.leaders).toContain(r.group);
      for(const line of [r.nature,r.business,r.money,r.contract])expect(line.length).toBeGreaterThan(20);
    }
  });
  it('정미년 열 가지 해석과 2027년 양력 열두 달의 첫 절기를 차례로 보여준다',()=>{
    const starts=['1월 5일','2월 4일','3월 6일','4월 5일','5월 6일','6월 6일','7월 7일','8월 8일','9월 8일','10월 8일','11월 8일','12월 7일'];
    expect(new Set(newYear2027.map(x=>x.title)).size).toBe(10);
    for(const x of ILGAN){
      const m=months2027(x.idx);
      expect(m.map(v=>v.from)).toEqual(starts);
      expect(m[6].ganjiKo).toBe('정미');
      expect(m[0].ganjiKo).toBe('신축');
      expect(m[11].ganjiKo).toBe('임자');
      expect(new Set(m.map(v=>v.line)).size).toBe(12);
      expect(new Set(m.map(v=>v.action)).size).toBe(12);
      for (const v of m)expect(v.action.length).toBeGreaterThan(12);
    }
    expect(yearRead(4,2027)).toMatchObject({stemStar:'정인',branchStar:'겁재'});
  });
});

describe('2027년 주제별 절기',()=>{
  it('입춘 이후 월간 십성으로 각 주제를 고르고 겹치는 달도 남긴다',()=>{
    expect(new Set(yearScenes.map(row=>row[0])).size).toBe(10);
    for(const {idx} of ILGAN){
      const months=months2027(idx);
      const rows=annualFocus(months);
      expect(rows.map(r=>r.star)).toEqual(['식신','정재','정관']);
      for(const r of rows){
        expect(r.all.length).toBeGreaterThan(0);
        expect(r.all.map(m=>m.from)).toEqual(yearRead(idx,2027).months.slice(0,11).filter(m=>m.star===r.star).map(m=>m.from));
        for(const m of r.all)expect(months[m.month-1].star).toBe(r.star);
      }
    }
    expect(annualFocus(months2027(4)).map(r=>r.all[0].month)).toEqual([10,3,5]);
  });
});
