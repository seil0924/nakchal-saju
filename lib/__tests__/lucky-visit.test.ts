import {describe,it,expect} from 'vitest';
import {balance,visitDays,findSpots,elements} from '../lucky-visit';
import {places,regions} from '../lucky-places';
import {chartFromInput} from '../preview';
import {chartFromBirth,todayPillar} from '../engine';
import {officerOf,AVOID} from '../daypicker-en';
import {weakElOf} from '../taek-house';

describe('개운 명당',()=>{
  it('전국 17개 지역에서 오행을 각각 찾을 수 있고 대표 좌표와 출처가 있다',()=>{
    expect(regions).toHaveLength(17);
    expect(places.length).toBeGreaterThanOrEqual(150);
    expect(new Set(places.map(p=>p.name)).size).toEqual(places.length);
    for(const r of regions)for(const e of elements)expect(findSpots(r,e.name,'',null).length).toBeGreaterThan(0);
    for(const p of places){
      expect(p.lat).toBeGreaterThan(33);expect(p.lat).toBeLessThan(39);
      expect(p.lng).toBeGreaterThan(124);expect(p.lng).toBeLessThan(131);
      expect(p.tags).toMatch(/^[목화토금수]+$/);
      expect(p.source).toMatch(/^https:\/\/(ko|en)\.wikipedia\.org\/wiki\//);
      expect(decodeURIComponent(p.map)).toContain(p.name);
    }
  });
  it('공백 검색, 오행과 거리순을 함께 적용하며 기준 위치를 바꾸어도 원본 순서를 보존한다',()=>{
    const p=places.find(x=>x.name==='해동용궁사')!;
    const near=findSpots('','수','',p);
    expect(near[0].km).toBe(0);
    expect(near[0].name).toBe(p.name);
    expect(near.every((v,i)=>!i||v.km!>=near[i-1].km!)).toBe(true);
    expect(findSpots('부산','화','해동 용궁',null)[0].name).toBe(p.name);
    expect(findSpots('서울','','해동용궁사',null)).toHaveLength(0);
    const prayer=findSpots('','','',null,true);
    expect(prayer).toHaveLength(44);
    expect(prayer.map(p=>p.name)).toContain('팔공산 갓바위');
    expect(prayer.map(p=>p.name)).not.toContain('서울숲');
    expect(places[0].name).toBe('서울숲');
  });
  it('음력, 시간 미상과 출생지 보정에 기존 명식과 같은 오행을 쓴다',()=>{
    for(const cal of ['solar','lunar'] as const)for(const time of [null,'12:00','00:12']){
      const chart=chartFromInput('1980-08-04',time,cal,false,'수원')!;
      const result=balance(chart);
      expect(result.counts).toEqual(chartFromBirth('1980-08-04',time,cal,false,'수원').dist);
      expect(result.first).toBe(weakElOf(chart));
      expect(result.tied).toContain(result.first);
      expect(result.counts.reduce((a,b)=>a+b)).toBe(time?8:6);
    }
  });
  it('연말과 윤일에도 미래 날짜만 제시하고 충과 기피일을 제외한다',()=>{
    for(const today of ['2026-12-16','2028-02-22'])for(let branch=0;branch<12;branch++)for(let el=0;el<5;el++){
      const dates=visitDays(today,branch,el);
      expect(dates).toHaveLength(3);
      const weekends=visitDays(today,branch,el,true);
      expect(weekends.every(d=>['토','일'].includes(d.dow))).toBe(true);
      expect(new Set(dates.map(d=>d.ymd)).size).toBe(3);
      for(const day of dates.concat(weekends)){
        const diff=(Date.parse(day.ymd)-Date.parse(today))/86400000;
        expect(diff>0&&diff<=30).toBe(true);
        const [y,m,d]=day.ymd.split('-').map(Number);
        expect(Math.abs(todayPillar(y,m,d).zhi-branch)).not.toBe(6);
        expect(AVOID).not.toContain(officerOf(new Date(y,m-1,d,12)));
      }
    }
  });
});
