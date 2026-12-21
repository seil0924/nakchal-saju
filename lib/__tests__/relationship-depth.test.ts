import {describe,it,expect} from 'vitest';
import {relationshipDepth} from '../relationship-depth';
import {computeReport,type ReportInput} from '../report';
import {chartFromBirth,compute} from '../engine';
import {stemStar} from '../ilgan';
import {scenes} from '../relationship-scenes';
import {moveDays} from '../taek-map';
import {dateFromYmd} from '../kst';
import {paragraphs} from '../report-pdf';
import {GAN_KO,ZHI_KO} from '../siksin';

const me={birth:'1974-05-16',time:'14:32',city:'부산',gender:'F'} as const;
const now='2026-12-22';
const inputs={client:'1980-06-23',legal:'2013-06-04',ally:'2016-10-11',partner:'1970-02-11',jari:{deg:125,km:8.9,door:2,desk:7}};
const samples=[
  ['balju',['處']],['gunghap',['同','協']],['daeun',['法','運']],['ijeon',['宅']],
] as const;
const make=(input:ReportInput,year=2027,day=now)=>relationshipDepth(input,chartFromBirth(input.birth,input.time??null,'solar',false,input.city),day,year);
const plain=(html:string)=>paragraphs(html).map(p=>p.text).join(' ');

describe('발주처·협정·회사·자리 사주를 원국과 함께 읽는 상세 사례',()=>{
  it.each(samples)('%s 본문과 PDF에 해당 상품의 사례만 넣고 무료·다른 상품·택일권에는 보내지 않는다',(cat,keys)=>{
    const input={...me,...inputs,cat};
    const full=computeReport(input,2,2027),free=computeReport(input,0,2027),dates=computeReport(input,1,2027);
    const detail=make(input,2027,full.asOf);
    expect(Object.keys(detail)).toEqual(keys);
    for(const mk of keys){
      const section=full.sections.find(s=>s.mk===mk)!;
      const first=plain(detail[mk]).split(' ').slice(0,4).join(' ');
      expect(section.html).toContain(detail[mk]);
      expect(plain(section.html)).toContain(plain(detail[mk]));
      expect(JSON.stringify([free,dates])).not.toContain(first);
      expect(JSON.stringify({...free,sections:[]})).not.toContain(detail[mk]);
    }
    const pass=computeReport(input,0,2027,true);
    expect(pass.sections).toEqual(cat==='balju'?full.sections:free.sections);
  });
  it('60일주와 열 가지 상대 일간, 시각 유무를 바꿔도 실제 두 일간의 십성으로 읽는다',()=>{
    const distinct=new Set<string>(),seen=new Set<string>();
    for(let i=0;i<120;i++){
      const birth=new Date(Date.UTC(1961,1,2+i)).toISOString().slice(0,10);
      const partner=new Date(Date.UTC(1962,1,3+i*2)).toISOString().slice(0,10);
      const time=i<60?'11:40':null;
      const c=chartFromBirth(birth,time);
      distinct.add(c.dGan+'-'+c.dZhi);
      const [y,m,d]=partner.split('-').map(Number);
      const g=compute(y,m,d,null).dGan;
      const star=stemStar(c.dGan,g);
      seen.add(star);
      for(const [party,cat,key] of [['partner','gunghap','同'],['ally','gunghap','協'],['client','balju','處'],['legal','daeun','法']] as const){
        const input={birth,time,cat,[party]:partner};
        const html=relationshipDepth(input,c,now,2027)[key];
        expect(html).toContain(scenes[party][star][0]);
        expect(html).toContain(scenes[party][star][2]);
        expect(html).not.toMatch(/undefined|null|NaN|무조건|낙찰 확률|대박|보장합니다/);
        if(!time)expect(html).not.toMatch(/시주|시지|시각의/);
        else expect(html).toContain(GAN_KO[c.hGan!]+ZHI_KO[c.hZhi!]+' 시주');
      }
    }
    expect(distinct.size).toBe(60);
    expect(seen.size).toBe(10);
  },20000);
  it('시주가 달라지면 마지막 점검이 달라지고 양쪽 대상을 입력해도 같은 설명을 반복하지 않는다',()=>{
    for(const [cat] of samples){
      const input={...me,...inputs,cat};
      const x=make(input),y=make({...input,time:'00:52'}),z=make({...input,time:null});
      expect(x).not.toEqual(y);expect(x).not.toEqual(z);
      const lines=[...Object.values(x).join('').matchAll(/<p>(.*?)<\/p>/g)].map(r=>r[1]);
      expect(new Set(lines).size).toBe(lines.length);
      expect(Object.values(z).join('')).toContain('여섯 글자');
    }
  });
  it('설립일, 선택 연도와 실제 회사의 이름을 구분하고 허용 연도를 넘어서지 않는다',()=>{
    const input={...me,...inputs,cat:'daeun'};
    expect(make(input,2026).法).toBe(make(input,2029).法);
    expect(make(input,2026).運).not.toBe(make(input,2029).運);
    expect(make(input,2100).運).not.toContain('2101년');
    const bad='<img src=x onerror=alert(1)>';
    for(const [cat] of samples){
      const X={...input,cat};
      expect(make({...X,clientName:bad,allyName:bad,legalName:bad,partnerName:bad,jari:{...inputs.jari,from:bad,to:bad}})).toEqual(make(X));
    }
  });
  it('주소 없이도 배치가 있으면 읽되 주소와 면적, 빠진 대상을 지어내지 않는다',()=>{
    for(const [cat] of samples)expect(make({...me,cat})).toEqual({});
    expect(make({...me,cat:'balju',client:'2024-02-30'})).toEqual({});
    expect(make({...me,cat:'newyear',...inputs})).toEqual({});
    const room=make({...me,cat:'ijeon',jari:{desk:2,door:6}}).宅;
    expect(room).toContain('문은 서쪽');
    expect(room).not.toMatch(/km|남동쪽은/);
    const moved=make({...me,cat:'ijeon',jari:{km:8.9,deg:125}}).宅;
    expect(moved).toContain('남동쪽은');expect(moved).toContain('8.9km');
    expect(moved).toContain('판단을 보류');
    for(const day of moveDays(dateFromYmd(now),90).filter(d=>d.name==='성').slice(0,1)){
      expect(moved).toContain(day.month+'월 '+day.day+'일');
    }
    expect(make({...me,cat:'ijeon',jari:{deg:119}},2027,'2027-02-28').宅).not.toEqual(moved);
  });
});
