import {describe,it,expect} from 'vitest';
import {forVisit,visitDays} from '../lucky-calendar';
import {balance,findSpots,elements,national,closest} from '../lucky-visit';
import {topThree} from '../lucky-top';
import {guides,references,wishes} from '../lucky-guides';
import {photos} from '../lucky-photos';
import {existsSync} from 'node:fs';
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
  it('모든 장소에 각자의 이야기와 오행별 풍경이 있고 실제 전승은 출처로 연결한다',()=>{
    expect(Object.keys(guides).sort()).toEqual(places.map(p=>p.name).sort());
    expect(Object.keys(references).length).toBeGreaterThanOrEqual(20);
    for(const p of places){
      expect(Object.keys(p.guide.sights).sort()).toEqual(p.tags.split('').sort());
      expect(p.guide.why.length).toBeGreaterThan(30);
      expect(wishes).toContain(p.guide.wish);
      if(p.reference)expect(new URL(p.reference.url).protocol).toBe('https:');
    }
    for(const k of ['title','why','tryIt'] as const)expect(new Set(places.map(p=>p.guide[k])).size).toBe(places.length);
    for(const w of wishes)expect(findSpots('','','',null,false,w).length).toBeGreaterThan(0);
    const legends=findSpots('','','',null,false,'',true);
    expect(legends).toHaveLength(Object.keys(references).length);
    expect(legends[0].name).toBe('팔공산 갓바위');
    expect(findSpots('경북','금','복 돼지',null,true,'재물운').map(p=>p.name)).toEqual(['불국사']);
    expect(findSpots('경북','금','복돼지',null,true,'합격운')).toEqual([]);
  });
  it('150곳을 개별 평가하고 사진, 사용 조건, 등급 근거를 모두 제공한다',()=>{
    expect(places.map(p=>p.name).sort()).toEqual(Object.keys(photos).sort());
    for(const p of places){
      expect(p.basis.length).toBeGreaterThan(8);
      if(p.grade==='A'||p.grade==='S')expect(p.reference).toBeTruthy();
      const photo=photos[p.name];
      expect(existsSync('public/myeongdang/'+photo.file)).toBe(true);
      expect(photo.author).toBeTruthy();
      expect(new URL(photo.source).hostname).toBe('commons.wikimedia.org');
      expect(photo.terms).toMatch(/^https:/);
    }
    expect(['S','A','B','L'].map(g=>places.filter(p=>p.grade===g).length)).toEqual([5,15,99,31]);
    expect(national().every((p,i,a)=>!i||p.heritage<=a[i-1].heritage)).toBe(true);
    for(const r of regions)expect(national('',r).every(p=>p.region===r)).toBe(true);
  });
  it('8가지 소원과 모든 오행 조합에서 추천 세 곳과 거리순 세 곳을 구분한다',()=>{
    for(const w of wishes){
      expect(national(w).length).toBeGreaterThanOrEqual(10);
      const tied=topThree({first:0,tied:[0,1],counts:[0,0,2,3,1],branch:0},w);
      expect(new Set(tied.map(p=>p.primary)).size).toBe(2);
      expect(tied.every(p=>p.tags.includes(elements[p.primary].name))).toBe(true);
      const winners=new Set();
      for(let first=0;first<5;first++){
        const counts=elements.map((_,i)=>i===first?0:2);
        const result=topThree({first,tied:[first],counts,branch:0},w);
        expect(new Set(result.map(p=>p.name)).size).toBe(3);
        expect(result.every((p,i)=>p.tags.includes(elements[first].name)&&p.total<=100&&(!i||'SABL'.indexOf(result[i-1].grade)<'SABL'.indexOf(p.grade)||(result[i-1].grade===p.grade&&result[i-1].total>=p.total)))).toBe(true);
        winners.add(result[0].name);
      }
      expect(winners.size).toBeGreaterThan(1);
      const near=closest(places[0],w);
      expect(near.length).toBe(3);
      expect(near.every((p,i)=>!i||near[i-1].km!<=p.km!)).toBe(true);
    }
    expect(closest(places[0],'')[0].km).toBe(0);
    expect(closest(places[0],'',places[0].name).some(p=>p.name===places[0].name)).toBe(false);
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
      const target=forVisit({branch,first:el,tied:[el],counts:elements.map((_,i)=>i===el?0:2)},places[0],'가족운',el);
      const dates=visitDays(today,target);
      expect(dates).toHaveLength(3);
      const weekends=visitDays(today,target,true);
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
