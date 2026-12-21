import {describe,it,expect} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {businessPlan} from '../business-plans';
import {activeCycle} from '../business-annual-depth';
import {decisionMonths} from '../decision-months';
import {GAN} from '../manse-core';
import {stemStar} from '../ilgan';
import {name,root} from '../business-contacts';
import {cashRunway} from '../cash-runway';
import {computeReport} from '../report';

const today='2026-12-21';
const input={birth:'1993-07-26',partner:'1978-10-03',city:'서울',time:'08:45',gender:'M' as const};
function read(birth:string,partner:string,time:string|null,day=today,gender?:'M'|'F'){
  const c=chartFromBirth(birth,time,'solar',false,'서울');
  const cycle=ownerCycle({birth,time,gender,city:'서울'},c,day,Number(day.slice(0,4))+1);
  const {chapters}=businessPlan('strategy',c,cycle,partner,day,true);
  const part=(key:string)=>chapters.find(s=>s.mk===key)!.html;
  return {chapters,chart:c,cycle,part,year:['年一','年二','年三','年四'].map(part).join('')};
}

describe('두 명식과 절기월을 연결한 실행 계획',()=>{
  it('동업은 같은 여섯 글자의 범위에서 비교하고 연간·종합의 원국과 실행은 대표 시주를 반영한다',()=>{
    const a=read(input.birth,input.partner,input.time,today,'M');
    const b=read(input.birth,input.partner,'16:45',today,'M');
    const no=read(input.birth,input.partner,null);
    for(const mk of ['伴序','伴役','伴財','伴決','伴時'])expect(a.part(mk)).toEqual(b.part(mk));
    expect(a.year).toContain('신자진 삼합');
    expect(a.year).toContain('진술충');
    expect(b.year).not.toContain('신자진 삼합');
    expect(no.year).not.toMatch(/신자진 삼합|시지 |시주 [가-힣]{2}의|대운의/);
    expect(no.part('策')).not.toMatch(/시지 |대운의/);
    expect(a.part('年策')).not.toEqual(b.part('年策'));
    expect(a.part('策')).not.toEqual(b.part('策'));
  });

  it('동업자 월주와 연주의 차이는 일주가 같아도 가격과 단골 거래를 합의하는 근거를 바꾼다',()=>{
    const a=read(input.birth,'1979-06-02',null);
    const b=read(input.birth,'1980-05-27',null);
    expect(chartFromBirth('1979-06-02',null).dGan).toBe(chartFromBirth('1980-05-27',null).dGan);
    expect(chartFromBirth('1979-06-02',null).dZhi).toBe(chartFromBirth('1980-05-27',null).dZhi);
    expect(a.part('伴役')).not.toBe(b.part('伴役'));
    expect(a.part('伴決')).not.toBe(b.part('伴決'));
    expect(a.part('策')).not.toBe(b.part('策'));
  });

  it('30일 구간 끝의 월주와 웹 계산기의 지연 잔액이 일치한다',()=>{
    const r=read(input.birth,input.partner,input.time);
    const peer=chartFromBirth(input.partner,null);
    const periods=r.part('策').split('<h3>').slice(1);
    const cash=cashRunway(['300','600','450','250','300','500','400'])!;
    const windows=decisionMonths(r.chart,today);
    expect(periods).toHaveLength(3);
    for(const [i,line] of periods.entries()){
      const date=new Date(Date.parse(today)+(30*i+29)*86400000).toISOString().slice(0,10);
      const m=windows.find(m=>m.from<=date&&m.to>=date)!;
      expect(line).toContain(m.name+'월');
      expect(line).toContain('대표의 '+name(r.chart.dGan,r.chart.dZhi)+' 일주에서 '+m.star);
      expect(line).toContain('동업자의 '+name(peer.dGan,peer.dZhi)+' 일주에서 '+stemStar(peer.dGan,GAN.findIndex(g=>g===m.hanja[0])));
      const {planned,late}=cash.rows[i];
      expect(line).toContain(planned+'만 원이 남습니다.');
      expect(line).toContain(Math.abs(late)+'만 원이 '+(late<0?'부족합니다.':'남습니다.'));
    }
    expect(periods[2]).toContain('2027년 3월 20일까지');
  });

  it('대운을 전환 월 전후로 다시 읽고 첫 대운 전과 종료 후는 건너뛴다',()=>{
    const {cycle,year}=read(input.birth,input.partner,input.time,'2028-12-25','M');
    const next=cycle.cycle!.blocks.find(b=>b.from.y===2029)!;
    const date='2029-'+String(next.from.m).padStart(2,'0')+'-01';
    expect(activeCycle(cycle,date)).toBe(next);
    expect(activeCycle(cycle,'2028-12-31')?.ganjiKo).not.toBe(next.ganjiKo);
    expect(activeCycle(cycle,'1994-01-01')).toBeUndefined();
    expect(activeCycle(cycle,'2190-01-01')).toBeUndefined();
    expect(year).toContain('2029년 '+next.from.m+'월 무렵부터 '+next.ganjiKo+' 대운');
  });

  it('동업과 연간에 쓰는 유료 대목은 종합에서도 결제 전에는 전달하지 않는다',()=>{
    for(const cat of ['annual','duo','strategy']){
      const free=JSON.stringify(computeReport({...input,cat},0));
      const paid=JSON.stringify(computeReport({...input,cat},2));
      const heads=['전화를 끊고 둘이 나눌 첫마디','반년 간격으로 장부 두 번 펼치기','웹 계산기의 가상 거래'];
      for(const [i,h] of heads.entries()){
        expect(free).not.toContain(h);
        if(cat==='strategy'||(cat==='annual'&&i===1)||(cat==='duo'&&i===0))expect(paid).toContain(h);
      }
    }
  });

  it('60일주와 서로 다른 동업자에게 두 월주, 일지의 본기와 12절기월이 실제로 반영된다',()=>{
    const iso=(d:number)=>new Date(Date.UTC(1951,0,d)).toISOString().slice(0,10);
    const used=new Set<string>();
    for(let i=0;i<60;i++){
      const partner=iso(8000+i*23),date=i%2?'2028-02-29':'2029-02-03';
      const c=chartFromBirth(partner,null);
      const sample=read(iso(i+1),partner,i%4?null:'21:45',date,i%2?'F':'M');
      const jobs=sample.part('伴役'),money=sample.part('伴財');
      expect(jobs).toContain(name(c.mGan,c.mZhi)+'월의 본기');
      expect(jobs).toContain(name(sample.chart.mGan,sample.chart.mZhi)+'월의 본기');
      expect(money).toContain(root(c,c.dZhi));
      for(const m of decisionMonths(sample.chart,date))expect(sample.year).toContain(m.term+' '+m.name+'월');
      for(const section of sample.chapters){
        expect(section.html).not.toMatch(/undefined|NaN|null|매출이 오릅니다|성공을 보장/);
        const lines=[...section.html.matchAll(/<p>(.*?)<\/p>/g)].map(x=>x[1]);
        expect(new Set(lines).size).toBe(lines.length);
      }
      used.add(sample.part('策'));
    }
    expect(used.size).toBe(60);
  },20000);
});
