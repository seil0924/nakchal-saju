import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {ownerConcerns,concernQuestion} from '../owner-concern';
import {topicFocus} from '../owner-topics';
import {computeReport} from '../report';
import {CAT_INFO} from '../report-categories';
import {POST as homeCard} from '@/app/api/card/route';
import {POST as create} from '@/app/api/report/route';
import {getReport} from '../store';

const input={birth:'1974-05-16',cal:'solar',gender:'M',time:'09:20',city:'안양',name:'시연',ownerStage:'running'} as const;
const day='2026-12-20';
const post=(body:unknown)=>new Request('http://localhost/api/report',{method:'POST',body:JSON.stringify(body)});
beforeEach(()=>vi.useFakeTimers({toFake:['Date']}).setSystemTime(new Date(day+'T10:00:00Z')));
afterEach(()=>{vi.useRealTimers();});

describe('고민을 고른 날부터 보관함까지',()=>{
  it.each(['running','starting'] as const)('홈의 일곱 고민을 무료로 읽고 상세 본문의 첫 문단만 공개한다 · %s', async ownerStage=>{
    const response=await homeCard(post({...input,ownerStage}));
    const card=await response.json();
    expect(Object.keys(card.concerns)).toHaveLength(7);
    const raw=JSON.stringify(card);
    const openings=new Set<string>();
    for(const {id,topic} of ownerConcerns){
      const v={...input,ownerStage,concern:id,focusId:topicFocus(topic),cat:'daepyo'};
      const free=computeReport(v,0);
      const paid=computeReport({...v,focus:free.focus},2);
      const preview=card.concerns[id];
      expect(Object.keys(preview).sort()).toEqual(['basis','bridge','clue','dates','excerpt','id','lead','now','opening','paidTitle','past','personal','question']);
      expect(free.consultation).toEqual({current:preview});
      expect(free.included).toBeUndefined();
      expect(free.focus?.question).toEqual(concernQuestion(id,ownerStage));
      expect(paid.focus?.question).toEqual(free.focus?.question);
      expect(paid.consultation?.current).toEqual(preview);
      const {others,answer}=paid.consultation!;
      expect(answer!.length).toBeGreaterThanOrEqual(5);
      expect(new Set([id,...others!.map(row=>row.id)])).toHaveLength(7);
      expect(others!.flatMap(row=>row.answer).every(Boolean)).toBe(true);
      expect(preview.excerpt).toBe(answer![0]);
      expect(preview.bridge.issue).toBeTruthy();
      expect(preview.bridge.hint.length).toBeGreaterThan(30);
      expect(others!.every(row=>row.reply?.length===2)).toBe(true);
      expect(others!.every(row=>row.reply?.length && row.bridge?.issue)).toBe(true);
      expect(paid.consultation!.reply).toHaveLength(3);
      for(const paragraph of paid.consultation!.reply!){
        expect(raw).not.toContain(paragraph);
        expect(JSON.stringify(free)).not.toContain(paragraph);
      }
      expect(preview.lead).toContain('일주');
      expect(free.consultation?.depth).toBeUndefined();
      expect(paid.consultation?.depth?.join(' ')).toContain('대운');
      expect(preview.dates).toHaveLength(2);
      for (const date of preview.dates) expect(answer!.join(' ')).toContain(date.term);
      for (const text of [raw,JSON.stringify(computeReport(v,1)),JSON.stringify(free)]) {
        for(const paragraph of answer!.slice(1)) expect(text).not.toContain(paragraph);
      }
      openings.add(answer![0]);
    }
    expect(openings.size).toBe(7);
  },20000);

  it('고민 이름만 받으며 클라이언트가 보낸 질문과 본문을 무시한다',async()=>{
    const fake={question:'고객 입력 표시 금지',id:'card-partner',mk:'人',open:true};
    const response=await create(post({...input,cat:'daepyo',concern:'income',focusId:fake.id,focus:fake}));
    expect(response.status).toBe(200);
    const free=await response.json();
    expect(free.focus.id).toBe('card-money');
    expect(free.focus.question).toBe(concernQuestion('income'));
    const saved=await getReport(free.reportId);
    expect(saved?.concern).toBe('income');
    expect(saved?.focus?.question).toBe(free.focus.question);
    const bad=await create(post({...input,cat:'daepyo',concern:'__proto__',focus:fake}));
    expect((await getReport((await bad.json()).reportId))?.concern).toBeUndefined();
  });

  it('기존 질문이 있는 주문과 종합 상품의 유료 열람에도 일곱 고민을 모두 싣는다',()=>{
    for(const cat of ['daepyo','strategy']){
      const original={...input,cat,focusId:'ceo-role',partner:'1975-01-01'};
      expect(computeReport(original,0).included).toBeUndefined();
      const paid=computeReport(original,2);
      expect(paid.included).toHaveLength(7);
      expect(paid.consultation).toBeUndefined();
      expect(paid.book?.chapters).toHaveLength(8);
    }
  });
});

describe('특정 기간을 읽는 상품',()=>{
  it('개인 대운을 계산할 수 없는 주문은 만들지 않는다',async()=>{
    const response=await create(post({...input,cat:'decade',gender:undefined}));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({error:'gender_required'});
  });
  it.each(['newyear','decade'] as const)('%s의 무료·부분·유료 접근을 구분한다',cat=>{
    const reading={...input,cat,concern:'contracts' as const};
    const paid=computeReport(reading,2);
    expect(paid.sections.map(s=>s.mk)).toEqual(CAT_INFO[cat].mks);
    expect(paid.sections.every(s=>s.html.length>0)).toBe(true);
    for(const level of [0,1]){
      const basic=computeReport(reading,level);
      expect(basic.meta).toEqual(paid.meta);
      expect(basic.consultation).toBeUndefined();
      expect(basic.sections.filter(s=>s.html)).toHaveLength(cat==='newyear'?1:2);
      expect(basic.sections.filter(s=>!s.free).every(s=>s.html==='')).toBe(true);
      for(const section of paid.sections.filter(s=>!s.free))
        expect(JSON.stringify(basic)).not.toContain(section.html.slice(0,130));
    }
  });

  it.each(['1920-02-08','1940-01-12','1950-10-10','1974-05-16'])('%s 출생은 마지막 해까지 대운 경계를 계산하며 기존 대운표를 바꾸지 않는다',birth=>{
    const c=chartFromBirth(birth,null);
    const client={birth,gender:'F'} as const;
    const old=ownerCycle(client,c,day).cycle!;
    const period=ownerCycle(client,c,day,2036).cycle!;
    expect(old.blocks).toHaveLength(8);
    expect(period.blocks.slice(0,8)).toEqual(old.blocks);
    expect(period.blocks.at(-1)!.from.y+10).toBeGreaterThan(2036);
    expect(period.finished).toBe(false);
    expect(period.index).toBeGreaterThanOrEqual(0);
    const paid=computeReport({...client,cat:'decade'},2);
    expect(paid.sections.map(row=>row.html).join('')).not.toContain('계산한 여덟 대운');
  });
});

describe('결제 전의 가상 사례와 실제 구매 본문',()=>{
  it('예시는 고정된 인물의 일곱 질문에서 첫 두 문단까지만 공개한다',async()=>{
    const {publicPassages}=await import('../owner-consult');
    const {demoOwner}=await import('../owner-concern');
    const passages=publicPassages();
    for(const {id,topic} of ownerConcerns){
      const paid=computeReport({...demoOwner,ownerStage:'running',cat:'daepyo',concern:id,focusId:topicFocus(topic)},2);
      expect(passages[id]).toEqual({title:paid.consultation!.current.paidTitle,lines:paid.consultation!.answer!.slice(0,2)});
    }
  });
  it('소제목을 붙인 뒤에도 원문의 순서와 문단 수가 유지된다',async()=>{
    const {consultChapters}=await import('../consult-chapters');
    for(const {id,topic} of ownerConcerns){
      const report=computeReport({...input,cat:'daepyo',concern:id,focusId:topicFocus(topic)},2);
      const lines=report.consultation!.answer!;
      const parts=consultChapters(id,lines);
      expect(parts.flatMap(p=>p.paragraphs)).toEqual(lines);
      expect(parts.length).toBe(id==='contracts'?4:3);
    }
  });
  it.each(['1974-05-16','1977-08-28','1993-09-24'])('%s의 10년 유료판은 두 해의 비교부터 읽는다',birth=>{
    const v={...input,birth,cat:'decade'};
    const free=computeReport(v,0);
    const paid=computeReport(v,2);
    expect(free.hero.headline).not.toBe(paid.hero.headline);
    expect(paid.hero.headline).toMatch(/\d{4}년.*\d{4}년/);
    expect(paid.hero.sub).toContain('정재');
    expect(paid.hero.sub).toContain('편재');
  });
});
