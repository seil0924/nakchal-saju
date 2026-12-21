import {describe,it,expect} from 'vitest';
import {computeReport,type ReportInput} from '../report';
import {CAT_INFO,type CatKey} from '../report-categories';
import {readingExample} from '../reading-example';
import {companyStudy} from '../company-study';
import {chartFromBirth,wonguk,compute} from '../engine';
import {companyChart,companyDaeun} from '../hoesa';

const sample:ReportInput={birth:'1972-03-04',time:'18:35',city:'전주',gender:'F'};
const owner=chartFromBirth(sample.birth,sample.time!);
const opening=(cat:CatKey,extra:Partial<ReportInput>={},level=2,year=2027)=>
  computeReport({...sample,cat,...extra},level,year);
describe('공개 원국으로 읽는 무료 대목',()=>{
  it('새해·대표·투찰의 기존 예고와 겹치지 않고 필수 원국이 없으면 생략한다',()=>{
    for(const cat of Object.keys(CAT_INFO) as CatKey[]){
      expect(readingExample(cat,[])).toBeNull();
      const note=readingExample(cat,wonguk(owner));
      if(['newyear','daepyo','sajeong'].includes(cat))expect(note).toBeNull();
      else{
        expect(note?.title).toContain(cat==='duo'?'월지':'시지');
        expect(note?.basis).not.toContain(sample.birth);
        expect(note?.scene).not.toMatch(/결제|구매|무조건|undefined|NaN/);
      }
    }
  });
  it('시각 모름과 동업 비교는 월지로 읽고, 십성마다 상품에 따라 장면을 바꾼다',()=>{
    const lines=new Set<string>();
    for(let day=1;day<=60;day++){
      const p=wonguk(compute(1980,3,day%28+1,null));
      for(const cat of Object.keys(CAT_INFO) as CatKey[]){
        if(['newyear','daepyo','sajeong'].includes(cat))continue;
        const note=readingExample(cat,p)!;
        lines.add(note.scene);
        expect(note.title).toContain('월지');
        expect(note.basis).not.toContain('태어난 시각');
      }
    }
    expect(lines.size).toBe(110);
    expect(readingExample('duo',wonguk(owner))).toEqual(readingExample('duo',wonguk(owner).slice(0,3)));
  });
});
describe('회사 대운을 설립일 기준으로 끝까지 계산한다',()=>{
  it('일흔아홉 해를 지난 뒤에도 다음 구간을 현재 구간과 구분한다',()=>{
    for(const [legal,year] of [['1900-09-10',2026],['1947-05-12',2026],['1947-05-12',2027],['2010-03-22',2029]] as const){
      const ch=companyChart(legal)!;
      const d=companyDaeun(ch,year,true);
      const index=Math.floor((year-ch.foundYear)/10);
      expect(d.curBlock).toBe(index);
      expect(d.list[index].cur).toBe(true);
      const start=ch.foundYear+10*index;
      const free=opening('daeun',{legal},0,year),paid=opening('daeun',{legal},2,year);
      expect(free.sections[0].html).toContain(start+'~'+(start+9)+'년');
      expect(free.sections.slice(1).every(s=>s.html==='')).toBe(true);
      const html=paid.sections[2].html;
      expect(html).toContain('다음 '+(start+10)+'년부터');
      expect(html).toContain('630만 원');
      expect(html).not.toMatch(/NaN|undefined|\?\?|반드시|차입을 권장/);
    }
  });
  it('설립 전 연도는 설립 연도부터 시작하며 1월 초와 12월 대설을 모두 표시한다',()=>{
    const r=opening('daeun',{legal:'2020-03-02'},2,2015);
    expect(r.selYear).toBe(2020);
    const topics=companyStudy(owner,compute(2020,3,2,null),2020,2027,'2026-12-21',true);
    const html=topics[2].html;
    expect(html).toContain('1월 초');
    expect(html).toContain('12월 7일 대설');
    expect(html).toContain('2034년');
    const body=companyStudy(owner,compute(2020,3,2,null),2020,2027,'2027-12-21',true)[2].html;
    expect(body).not.toContain('1월 초');
    expect(body).toContain('12월 7일 대설');
  });
});
describe('동업과 협정의 대상을 바꾸지 않는다',()=>{
  it('상대 회사가 있는 경우도 우리 쪽은 본인 명식으로 읽고 6개월과 3년을 따로 계산한다',()=>{
    const input={partner:'1989-03-11',ally:'2009-12-21'};
    const free=opening('gunghap',input,0);
    expect(free.sections.filter(s=>s.html).map(s=>s.mk)).toEqual(['同點','協點']);
    const paid=opening('gunghap',input);
    for(const s of paid.sections.filter(s=>!s.free)){
      expect(s.html).not.toMatch(/대표님와|우리 법인|2인자|반드시|undefined|NaN/);
      expect(s.html).toContain('2027년부터 3년');
      expect(s.html.split('여섯 절기월')[1].match(/월<\/b><br>/g)).toHaveLength(6);
      expect(s.html).toContain('다섯 가지 질문');
    }
    const other=opening('gunghap',{...input,ally:'2003-12-21'});
    expect(paid.sections[1].html).toBe(other.sections[1].html);
    expect(paid.sections[3].html).not.toBe(other.sections[3].html);
  });
  it('자리 보고서가 입찰 점수를 노출하지 않고 후보 비교 순위는 결제 후에만 열린다',()=>{
    const room=opening('ijeon',{jari:{door:2,desk:6,deg:135,km:5}});
    expect(room.hero).toMatchObject({big:'남동',label:'이전 방향'});
    expect(room.hero.sub).toContain('출입문 동쪽');
    const dates={cands:['2027-03-16','2027-03-17'],purpose:'계약일'};
    expect(opening('bigyo',dates,0).hero.headline).not.toContain('1순위');
    expect(opening('bigyo',dates).hero.headline).toContain('1순위');
  });
});
