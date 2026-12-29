import {describe,it,expect,vi,beforeEach} from 'vitest';
import {POST} from '@/app/api/report/next/route';
import {CAT_INFO, type CatKey} from '../report-categories';
import {nextChoices, suggestedReadings, nextOffer} from '../next-reading';
import {ownerConcerns} from '../owner-concern';
import {topicFocus} from '../owner-topics';
import {overlapsBundle,purchaseFor,purchasesFor,yearOverlap} from '../product-access';
import {getReport,getReportAccess,purchasedInputs,saveReport,unlockLevel} from '../store';
import {computeReport} from '../report';
import {buyerKeyFromCookie} from '../buyer';
import {buyerCanViewReport} from '../buyer-report-access';
import {requireUser} from '../supabase/server';

vi.mock('../store',()=>({getReport:vi.fn(),getReportAccess:vi.fn(),saveReport:vi.fn(),unlockLevel:vi.fn(),purchasedInputs:vi.fn()}));
vi.mock('../buyer',()=>({buyerKeyFromCookie:vi.fn()}));
vi.mock('../supabase/server',()=>({requireUser:vi.fn()}));
vi.mock('../buyer-report-access',()=>({buyerCanViewReport:vi.fn()}));

const all=Object.keys(CAT_INFO) as CatKey[];
const paid=(cat:CatKey)=>({cat,id:'owned-'+cat,when:1,label:cat,unlocked:true,catalogVersion:2 as const});
describe('다 읽은 뒤의 제안',()=>{
  it.each(all)('%s를 다시 팔지 않고 진입점마다 가능한 무료 풀이가 있다',source=>{
    const targets=nextChoices(source,undefined,[]);
    expect(targets.length).toBeGreaterThan(0);
    expect(targets).not.toContain(source);
    expect(new Set(targets).size).toBe(targets.length);
    for (const target of targets) {
      expect(nextOffer(source,target).action).toContain('무료');
      expect(nextChoices(source,undefined,[paid(target)])).not.toContain(target);
    }
    expect(nextChoices(source,undefined,all.map(paid))).toHaveLength(0);
  });
  it('종합 구매자에게 포함된 상품을 다시 제안하지 않는다',()=>{
    expect(nextChoices('strategy',undefined,[])).toEqual(['calendar']);
    expect(nextChoices('calendar','',[paid('strategy')])).toEqual([]);
    expect(purchaseFor('duo',[paid('strategy')])?.cat).toBe('strategy');
    expect(purchaseFor('annual',[{...paid('annual'),unlocked:false}])).toBeUndefined();
    expect(overlapsBundle([paid('annual'),paid('calendar'),paid('duo')])).toEqual(['annual','duo']);
  });
  it('시작한 질문과 찾은 구매 내역에 맞는다',()=>{
    expect(suggestedReadings('daepyo','card-money')[0]).toBe('calendar');
    expect(suggestedReadings('daepyo','card-partner')[0]).toBe('duo');
    expect(nextChoices('daepyo','card-partner',[{...paid('duo'),cat:undefined,label:CAT_INFO.duo.name}])[0]).toBe('calendar');
  });
  it.each(ownerConcerns)('고민 $id 과 구매 내역에 맞는 질문만 남긴다',({id,topic})=>{
    const options=nextChoices('daepyo',topicFocus(topic),[],id);
    expect(options.length).toBeGreaterThan(0);
    expect(options.length).toBeLessThanOrEqual(3);
    const first={contracts:'calendar',income:'calendar',continue:'decade',expand:'newyear',trust:'duo',relief:'calendar',start:'newyear'};
    expect(options[0]).toBe(first[id]);
    for(const option of options) {
      expect(option).not.toBe('daepyo');
      const offer=nextOffer('daepyo',option,topicFocus(topic),id);
      expect(offer.action).toContain('무료');
      expect(offer.extra).not.toMatch(/무료|불안|마지막 기회|놓치면/);
      expect(nextChoices('daepyo',topicFocus(topic),[paid(option)],id)).not.toContain(option);
    }
    if(id==='relief')expect(options).toEqual(['calendar']);
  });
  it('신년과 절기월을 함께 열고, 연간 일정표 구매는 상세 풀이 구매로 취급하지 않는다',()=>{
    for(const other of ['annual','strategy'] as const) {
      expect(nextChoices('daepyo','card-business',[paid(other)],'expand')).not.toContain('newyear');
      expect(purchaseFor('newyear',[paid(other)])?.cat).toBe(other);
    }
    expect(yearOverlap('newyear',[paid('calendar_year')])?.cat).toBe('calendar_year');
    expect(purchaseFor('newyear',[paid('calendar_year')])).toBeUndefined();
    expect(nextChoices('daepyo','card-business',[paid('calendar_year')],'expand')).toContain('newyear');
    expect(nextChoices('calendar',undefined,[paid('newyear')])).not.toContain('annual');
    expect(yearOverlap('calendar',[paid('newyear')])?.cat).toBe('newyear');
    expect(nextChoices('daepyo',undefined,[{...paid('annual'),unlocked:false}],'start')).toContain('newyear');
    expect(nextChoices('daepyo',undefined,[],'start',{today:'2027-12-31'})).toContain('newyear');
    expect(nextChoices('daepyo',undefined,[],'start',{today:'2028-01-01'})).not.toContain('newyear');
    expect(nextChoices('calendar',undefined,[paid('newyear')],undefined,{today:'2028-01-01'})).not.toContain('annual');
  });
  it('보관함 저장이 막혀도 직전 상품과 포함된 세 권, 기간이 겹치는 상품을 제외한다',()=>{
    expect(nextChoices('calendar',undefined,[],undefined,{continuedFrom:'daepyo'})).not.toContain('daepyo');
    expect(nextChoices('calendar',undefined,[],undefined,{continuedFrom:'strategy'})).toEqual([]);
    expect(nextChoices('calendar',undefined,[],undefined,{continuedFrom:'newyear'})).not.toContain('annual');
    expect(nextChoices('decade',undefined,[],undefined,{continuedFrom:'strategy'})).toEqual(['calendar']);
  });
  it('같은 상품이 포함된 구매가 여러 건이면 하나만 임의로 선택하지 않는다',()=>{
    const items=[paid('strategy'),paid('duo'),{...paid('duo'),id:'other-pair'},{...paid('duo'),unlocked:false}];
    expect(purchasesFor('duo',items).map(r=>r.id)).toEqual(['owned-duo','other-pair','owned-strategy']);
    expect(purchasesFor('annual',items)).toEqual([paid('strategy')]);
  });
});
const body={id:'original',t:'secret',cat:'calendar',reuse:true};
const original={birth:'1975-07-17',name:'비공개',gender:'M' as const,cat:'daepyo',time:'11:00',city:'안양',worry:'비공개',partner:'1999-01-01'};
function post(fields:Record<string,unknown>={},site='same-origin'){
  return POST(new Request('http://localhost/api/report/next',{method:'POST',headers:{'Content-Type':'application/json','sec-fetch-site':site},body:JSON.stringify({...body,...fields})}));
}
beforeEach(()=>{
  vi.resetAllMocks();
  vi.mocked(getReport).mockResolvedValue(original);
  vi.mocked(getReportAccess).mockResolvedValue({owner:null,token:'secret'});
  vi.mocked(requireUser).mockResolvedValue(null);
  vi.mocked(buyerKeyFromCookie).mockReturnValue(null);
  vi.mocked(purchasedInputs).mockResolvedValue([]);
  vi.mocked(unlockLevel).mockResolvedValue(2);
  vi.mocked(saveReport).mockResolvedValue({id:'new',token:'new-token'});
});
describe('출생 정보로 이어 보는 기본 풀이',()=>{
  it('본인이 명시적으로 선택해야만 복사하고 상대 정보와 연락 정보는 제외한다',async()=>{
    const res=await post({birth:'2002-01-01',name:'변경',amount:0,partner:'1999-01-01'});
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(await res.json()).toEqual({reportId:'new',token:'new-token',label:expect.any(String)});
    const [input]=vi.mocked(saveReport).mock.calls[0];
    expect(input).toMatchObject({birth:original.birth,cat:'calendar',time:'11:00',city:'안양'});
    expect(input.journey).toEqual({source:'followup',cat:'calendar',edition:2,id:expect.stringMatching(/^[a-f0-9]{32}$/)});
    for(const key of ['name','partner','worry','amount','buyerPhone','t','id'])expect(input).not.toHaveProperty(key);
    const free=computeReport(input,false);
    expect(free.sections.some(s=>s.free && s.html)).toBe(true);
    expect(free.sections.every(s=>s.free || !s.html)).toBe(true);
    expect(free.nextTip).toBeUndefined();
  });
  it('원 풀이가 무료이거나 권한을 확인하지 못하면 거절',async()=>{
    expect((await post({t:'invalid'})).status).toBe(403);
    expect((await post({},'cross-site')).status).toBe(403);
    vi.mocked(unlockLevel).mockResolvedValue(0);
    expect((await post()).status).toBe(403);
    vi.mocked(unlockLevel).mockResolvedValue(2);
    vi.mocked(getReportAccess).mockResolvedValue({owner:null,token:body.id});
    expect((await post({t:body.id})).status).toBe(403);
    expect(saveReport).not.toHaveBeenCalled();
    vi.mocked(buyerCanViewReport).mockResolvedValue(true);
    expect((await post({t:body.id})).status).toBe(200);
  });
  it('출생 정보 선택, 두 사람 동의, 실제 생일, 상품 범위 확인',async()=>{
    for(const fields of [{reuse:false},{cat:'daepyo'},{cat:'strategy'},{cat:'other'},{cat:'duo',partner:'1977-02-09'},
      {cat:'duo',partner:'1977-02-29',partnerAgrees:true},{cat:'duo',partnerAgrees:true,partner:'2100-08-12'}])
      expect((await post(fields)).status).toBe(400);
    expect(saveReport).not.toHaveBeenCalled();
    expect((await post({cat:'duo',partner:'1977-02-09',partnerAgrees:true})).status).toBe(200);
    expect(vi.mocked(saveReport).mock.calls[0][0].partner).toBe('1977-02-09');
  });
  it('캘린더에서 대표 사주로 넘어갈 때 실제 선택한 상황을 반영한다',async()=>{
    vi.mocked(getReport).mockResolvedValue({...original,cat:'calendar'});
    expect((await post({cat:'daepyo'})).status).toBe(400);
    expect((await post({cat:'daepyo',stage:'starting'})).status).toBe(200);
    expect(vi.mocked(saveReport).mock.calls[0][0]).toMatchObject({cat:'daepyo',ownerStage:'starting',focusId:'card-money'});
    expect(vi.mocked(saveReport).mock.calls[0][0]).not.toHaveProperty('concern');
  });
  it.each([['duo','card-partner'],['gunghap','card-partner'],['daeun','card-business'],['sajeong','card-business']] as const)(
    '%s에서 대표 사주로 넘어갈 때 본인이 선택하지 않은 고민을 가정하지 않는다',async(cat,focusId)=>{
      vi.mocked(getReport).mockResolvedValue({...original,cat});
      expect((await post({cat:'daepyo',stage:'running',concern:'trust'})).status).toBe(200);
      const [input]=vi.mocked(saveReport).mock.calls[0];
      expect(input).toMatchObject({cat:'daepyo',ownerStage:'running',focusId});
      expect(input).not.toHaveProperty('concern');
      expect(input.focus?.question).not.toMatch(/믿었던|힘들어요|계속해도|한숨|안 남아요/);
  });
  it('저장된 성별은 그대로 사용하고, 다른 성별을 보내도 원장에서 읽은 값은 바꾸지 않는다',async()=>{
    const res=await post({cat:'decade',gender:'F',genderAgrees:true});
    expect(res.status).toBe(200);
    expect(vi.mocked(saveReport).mock.calls[0][0]).toMatchObject({cat:'decade',gender:'M'});
    expect(vi.mocked(saveReport).mock.calls[0][0]).not.toHaveProperty('genderAgrees');
  });
  it('처음으로 성별을 추가하면 대운용 입력과 동의를 모두 확인해 새 기록에만 저장한다',async()=>{
    const source={...original,gender:undefined};
    vi.mocked(getReport).mockResolvedValue(source);
    for(const extra of [{},{gender:'M'},{genderAgrees:true},{gender:'unknown',genderAgrees:true},{gender:'F',genderAgrees:'yes'}]){
      const res=await post({cat:'decade',...extra});
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({error:'gender_required'});
    }
    expect(saveReport).not.toHaveBeenCalled();
    expect((await post({cat:'decade',gender:'F',genderAgrees:true})).status).toBe(200);
    expect(vi.mocked(saveReport).mock.calls[0][0]).toMatchObject({cat:'decade',gender:'F'});
    expect(source.gender).toBeUndefined();
    expect((await post({cat:'newyear',gender:'M',genderAgrees:true})).status).toBe(200);
    expect(vi.mocked(saveReport).mock.calls[1][0].gender).toBeUndefined();
  });
  it('저장한 고민으로만 다음 선택을 좁히고, 현재 책에 없는 상품을 강제로 바꾸지 않는다',async()=>{
    vi.mocked(getReport).mockResolvedValue({...original,concern:'relief',focusId:'card-money'});
    expect((await post({cat:'newyear',concern:'expand'})).status).toBe(400);
    expect(saveReport).not.toHaveBeenCalled();
    expect((await post()).status).toBe(200);
  });
  it('보관함이 비어 있어도 결제한 기기에서 이미 본 풀이면 새 기본 풀이를 저장하지 않는다',async()=>{
    vi.mocked(buyerKeyFromCookie).mockReturnValue('device');
    vi.mocked(purchasedInputs).mockResolvedValueOnce([{
      cat:'calendar',birth:original.birth,gender:'M',city:original.city,time:original.time,name:original.name,
    }]);
    const response=await post();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({error:'matching_purchase'});
    expect(purchasedInputs).toHaveBeenCalledWith(null,'device');
    expect(saveReport).not.toHaveBeenCalled();
  });
  it('권한 확인 뒤에만 구매 기록을 조회하고 일시 장애는 입력 오류와 구분한다',async()=>{
    vi.mocked(buyerKeyFromCookie).mockReturnValue('device');
    vi.mocked(purchasedInputs).mockRejectedValueOnce(new Error('private'));
    expect((await post({t:'wrong'})).status).toBe(403);
    expect(purchasedInputs).not.toHaveBeenCalled();
    const res=await post();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({error:'report_unavailable'});
    expect(saveReport).not.toHaveBeenCalled();
  });
  it('회원 계정의 보관함에서 이어 읽을 때도 같은 사람의 새 주문을 만들지 않는다',async()=>{
    vi.mocked(getReportAccess).mockResolvedValue({owner:'member',token:null});
    vi.mocked(requireUser).mockResolvedValue({id:'member'} as any);
    vi.mocked(purchasedInputs).mockResolvedValueOnce([{
      cat:'newyear',birth:original.birth,gender:'M',city:original.city,time:original.time,
    }]);
    expect((await post({cat:'newyear',t:null})).status).toBe(409);
    expect(purchasedInputs).toHaveBeenCalledWith('member',null);
    expect(saveReport).not.toHaveBeenCalled();
  });
});

describe('한 권을 읽고 난 뒤만 보여 주는 발췌',()=>{
  it.each(['daepyo','strategy','calendar','duo','annual','decade','newyear'])('%s에서 고를 수 있는 다음 상품과 일치한다',cat=>{
    const input={birth:'1974-05-16',cat,gender:'M' as const,partner:cat==='duo'||cat==='strategy'?'1978-02-21':undefined};
    expect(computeReport(input,0).nextTip).toBeUndefined();
    const full=computeReport(input,2);
    const tips=full.nextTip!;
    const options=nextChoices(cat as CatKey,undefined,[]);
    for (const [product,tip] of Object.entries(tips)){
      expect(options).toContain(product);
      expect(tip.label).toBeTruthy();
      expect(tip.body).toBeTruthy();
      expect(JSON.stringify(tip)).not.toMatch(/undefined|NaN|1978|1974|3900|9900|결제/);
    }
    if(cat==='calendar')expect(tips.daepyo?.label).toContain('일주');
    if(cat==='strategy')expect(Object.keys(tips).filter(k=>k!=='calendar'&&k!=='decade')).toHaveLength(0);
  });
  it('지금 읽는 책에 저장된 성별이 없을 때만 새 대운용 성별 선택을 안내한다',()=>{
    const base={birth:'1974-05-16',cat:'daepyo',concern:'expand' as const,focusId:'card-business'};
    const tips=computeReport(base,2).nextTip!;
    expect(tips.decade?.needsGender).toBe(true);
    expect(tips.newyear?.label).toContain('정미년');
    expect(computeReport({...base,gender:'F'},2).nextTip?.decade?.needsGender).toBe(false);
    expect(computeReport({...base,gender:'M'},2).nextTip?.decade).toEqual(computeReport({...base,gender:'F'},2).nextTip?.decade);
    expect(computeReport({...base,concern:'relief'},2).nextTip).not.toHaveProperty('decade');
  });
  it('후속 권의 연도와 한 구절이 실제 무료 본문에 있는지 대조한다',()=>{
    const base={birth:'1993-09-24',time:'09:20',city:'안양',gender:'M' as const};
    const tips=computeReport({...base,cat:'daepyo',concern:'expand',focusId:'card-business'},2).nextTip!;
    expect(tips.decade?.body).toMatch(/\d{4}년.+[정편]재/);
    const free=computeReport({...base,cat:'decade'},0);
    expect(free.sections.filter(s=>s.free).map(s=>s.html).join(' ')).toContain(tips.decade?.body);
    expect(computeReport({...base,cat:'newyear'},0).hero.headline).toBe(tips.newyear?.body);
  });
});
