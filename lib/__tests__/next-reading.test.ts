import {describe,it,expect,vi,beforeEach} from 'vitest';
import {POST} from '@/app/api/report/next/route';
import {CAT_INFO, type CatKey} from '../report-categories';
import {nextChoices, suggestedReadings, nextOffer} from '../next-reading';
import {overlapsBundle,purchaseFor} from '../product-access';
import {getReport,getReportAccess,saveReport,unlockLevel} from '../store';
import {computeReport} from '../report';
import {buyerCanViewReport} from '../buyer-report-access';
import {requireUser} from '../supabase/server';

vi.mock('../store',()=>({getReport:vi.fn(),getReportAccess:vi.fn(),saveReport:vi.fn(),unlockLevel:vi.fn()}));
vi.mock('../supabase/server',()=>({requireUser:vi.fn()}));
vi.mock('../buyer-report-access',()=>({buyerCanViewReport:vi.fn()}));

const all=Object.keys(CAT_INFO) as CatKey[];
const paid=(cat:CatKey)=>({cat,id:'owned-'+cat,when:1,label:cat,unlocked:true});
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
  });
});

describe('한 권을 읽고 난 뒤만 보여 주는 발췌',()=>{
  it.each(['daepyo','strategy','calendar','duo','annual'])('%s에서 고를 수 있는 다음 상품과 일치한다',cat=>{
    const input={birth:'1974-05-16',cat,partner:cat==='duo'||cat==='strategy'?'1978-02-21':undefined};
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
    if(cat==='strategy')expect(Object.keys(tips).filter(k=>k!=='calendar')).toHaveLength(0);
  });
});
