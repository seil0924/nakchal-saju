import {describe,expect,it,vi} from 'vitest';
import {repeatMetrics,type RepeatOrder} from '../repeat-metrics';
import {getRepeatMetrics} from '../admin-repeat-metrics';
import {fingerprint} from '../visit-server';
import {listings} from '../offer-menu';

const db=vi.hoisted(()=>({from:vi.fn()}));
vi.mock('../supabase/admin',()=>({adminEnabled:()=>true,supabaseAdmin:()=>db}));
const since=Date.parse('2026-12-30T00:00:00Z');
const now=since+3600000;
const at=(seconds:number)=>new Date(since+1000*seconds).toISOString();
const reading='c'.repeat(32);
const original={visitor:fingerprint('browser'),session:fingerprint('tab'),channel:'naver_blog'};
const next={visitor:fingerprint('new-browser'),session:fingerprint('second-tab'),channel:'google'};
const event=(second:number,seq:number,body:object,visit=original)=>({
  slug:JSON.stringify({...visit,seq,...body}),created_at:at(second),
});
const entry=event(0,1,{screen:{kind:'home',device:'mobile',milestones:2}});
const link=event(1,2,{order:fingerprint('owner')});
const move=event(3,3,{screen:{kind:'reading',action:'solo_move'}});
const moved=[entry,link,move];
const owner:RepeatOrder={
  payment_id:'owner',product:'daepyo',customer:'owner-key',amount:4900,status:'paid',
  created_at:at(1),paid_at:at(2),test:false,reading,
};
const solo:RepeatOrder={...owner,payment_id:'set',product:'solo',amount:5000,created_at:at(4),paid_at:at(5),reading:undefined};
const followup=event(4,2,{order:fingerprint('set')},next);
const desktop=event(3,1,{screen:{kind:'reading',milestones:2,device:'desktop'}},next);

describe('대표 사주 실결제 고객에서 출발하는 1인 세트 이동과 차액 승인',()=>{
  it('재방문에서 주문한 경우 최초 상품의 유입처와 기기에 이동과 승인을 한 번 귀속한다',()=>{
    const again=event(3,1,{screen:{kind:'reading',action:'solo_move'}},{...original,session:fingerprint('again')});
    const report=repeatMetrics([followup,again,again,link,link,entry,desktop],[solo,owner,owner,solo],since,now);
    expect(report.overall).toMatchObject({payments:2,owners:1,eligible:1,moved:1,attempted:1,approved:1});
    expect(report.byChannel).toContainEqual(expect.objectContaining({channel:'naver_blog',approved:1,payments:1}));
    expect(report.byDevice).toContainEqual(expect.objectContaining({device:'mobile',moved:1,approved:1}));
    expect(report.bySegment).toContainEqual(expect.objectContaining({
      channel:'naver_blog',device:'mobile',owners:1,approved:1,
      products:[{product:listings.daepyo.name,buyers:1,repeaters:1,sameProduct:0}],
    }));
    expect(report.bySegment).toContainEqual(expect.objectContaining({
      channel:'google',device:'desktop',owners:0,approved:0,payments:1,
      products:[{product:listings.solo.name,buyers:1,repeaters:0,sameProduct:0}],
    }));
  });
  it('다른 브라우저에서는 원래 풀이의 익명 연결값이 맞을 때만 이동을 인정한다',()=>{
    for(const [id,moved] of [[reading,1],['other',0],[null,0]] as const){
      const screen={kind:'reading',action:'solo_move',...(id && {reading:fingerprint(id)})};
      const rows=[entry,link,desktop,event(3,2,{screen},next)];
      expect(repeatMetrics(rows,[owner,solo],since,now).overall).toMatchObject({moved,approved:moved});
    }
  });
  it('다른 방문자의 주문·과거 미계측 화면·승인 전 이동·공용 기기를 잘못 연결하지 않는다',()=>{
    const older=event(0,1,{screen:{kind:'home',device:'mobile'}});
    for(const rows of [[older,link,move],[move],[entry,link,{...move,created_at:at(1)}]]){
      expect(repeatMetrics(rows,[owner,solo],since,now).overall).toMatchObject({owners:1,moved:0,approved:0});
    }
    expect(repeatMetrics([older,link,move],[owner],since,now).overall.eligible).toBe(0);
    const second={...owner,customer:'different',payment_id:'second',reading:'e'.repeat(32)};
    const shared=[...moved,event(2,2,{order:fingerprint('second')})];
    expect(repeatMetrics(shared,[owner,second],since,now).overall).toMatchObject({eligible:2,moved:0});
    expect(repeatMetrics(moved,[owner,{...solo,customer:'different'}],since,now).overall).toMatchObject({moved:1,attempted:0});
  });
  it.each(['failed','pending','cancelled'])('%s는 차액 주문만 남기고 실결제·승인·재구매에 넣지 않는다',status=>{
    const result=repeatMetrics(moved,[owner,{...solo,status}],since,now);
    expect(result.overall).toMatchObject({payments:1,attempted:1,approved:0,products:[{buyers:1,repeaters:0}]});
  });
  it('올바른 금액과 시간 순서만 인정하고, 실패 후 승인도 주문 시도와 구매자 한 명으로 센다',()=>{
    for(const wrong of [{amount:0},{amount:3000},{amount:9900},{created_at:at(2)},{paid_at:at(3601)},{paid_at:null},{test:true}]){
      expect(repeatMetrics(moved,[owner,{...solo,...wrong}],since,now).overall.approved).toBe(0);
    }
    const retry={...solo,status:'failed',payment_id:'retry'};
    expect(repeatMetrics(moved,[owner,retry,solo],since,now).overall).toMatchObject({payments:2,attempted:1,approved:1});
  });
  it('점검 주문이 연결된 세션은 이동률 분모와 이동 근거에서 제외한다',()=>{
    const qa={...solo,payment_id:'internal',test:true,status:'failed'};
    const rows=[...moved,event(4,4,{order:fingerprint(qa.payment_id)})];
    expect(repeatMetrics(rows,[owner,solo,qa],since,now).overall).toMatchObject({owners:1,eligible:0,moved:0,approved:0});
    expect(repeatMetrics(moved,[{...owner,test:true}],since,now).overall).toMatchObject({payments:0,owners:0});
  });
});

describe('상품별 추가 구매 고객',()=>{
  it('상품별 첫 승인만 분모로 세고 같은 상품 반복과 다른 상품 추가 구매를 구분한다',()=>{
    const other={...owner,payment_id:'other',customer:'second'};
    const twice={...owner,payment_id:'same-product',paid_at:at(6)};
    const more={...twice,payment_id:'more',paid_at:at(7)};
    const another={...solo,payment_id:'second-set',customer:'second'};
    const s=repeatMetrics([], [more,owner,other,twice,another,{...owner,payment_id:'no-id',customer:null},
      {...owner,payment_id:'before',paid_at:at(-1)},{...owner,payment_id:'tip',product:null,paid_at:at(9)}],since,now);
    expect(s).toMatchObject({unidentified:1,overall:{payments:7,owners:2,eligible:0,products:[
      {product:listings.daepyo.name,buyers:2,repeaters:2,sameProduct:1},
      {product:listings.solo.name,buyers:1,repeaters:0,sameProduct:0},
    ]}});
    expect(s.bySegment).toMatchObject([{channel:'unknown',device:'unknown',payments:7}]);
  });
});

describe('서버 전용 원장 조회',()=>{
  function mockDb(tables:Record<string,object[]>,fail?:string){
    const selects:string[]=[];
    db.from.mockImplementation((table:string)=>({
      select(fields:string){selects.push(fields);return this;},
      or(){return this;},eq(){return this;},gte(){return this;},order(){return this;},
      range:async(from:number,to:number)=>({data:tables[table].slice(from,to+1),error:table===fail?'unavailable':null}),
      in:async()=>({data:tables[table],error:table===fail?'unavailable':null}),
    }));
    return selects;
  }
  const purchase={
    payment_id:'owner',report_id:'report-ref',buyer_key:'guest-secret',buyer_name:'가상상회',
    status:'paid',item:listings.daepyo.name,amount:4900,created_at:at(1),paid_at:at(2),level:2,
  };
  it('익명 구매 키로 회원 주문과 연결하고, 운영자·점검 이름을 제외하고 집계값만 내보낸다',async()=>{
    const fields=mockDb({
      payments:[
        purchase,
        {...purchase,payment_id:'set',report_id:'second-report',user_id:'member',item:listings.solo.name,amount:5000,created_at:at(4),paid_at:at(5)},
        {...purchase,payment_id:'admin',user_id:'staff',report_id:'staff-report'},
        {...purchase,payment_id:'operator',report_id:'qa-report'},
        {...purchase,payment_id:'test',buyer_name:'테스트',report_id:'test-report'},
        {...purchase,payment_id:'mystery',item:'비공개제목',report_id:null,buyer_key:'unrelated'},
      ],
      reports:[
        {id:'report-ref',subject:'가상상회',journey:{id:reading,source:'home',cat:'daepyo'}},
        {id:'qa-report',subject:'점검용'},
      ],
      profiles:[{id:'staff',role:'admin',email:'staff@invalid.invalid',name:'운영자'}],
      page_views:[entry,link,desktop,followup,event(3,2,{screen:{kind:'reading',action:'solo_move',reading:fingerprint(reading)}},next)],
    });
    const result=await getRepeatMetrics(7,now);
    expect(result?.overall).toMatchObject({payments:3,owners:1,eligible:1,moved:1,attempted:1,approved:1});
    expect(fields.join(',')).not.toMatch(/buyer_phone|birth|input->>time/);
    for(const value of ['report-ref','guest-secret','member','가상상회','비공개제목','staff@','buyer_key',reading,original.visitor]){
      expect(JSON.stringify(result)).not.toContain(value);
    }
  });
  it.each(['page_views','payments','reports','profiles'])('%s 조회 실패는 승인 0건과 구별한다',async fail=>{
    mockDb({page_views:[],payments:[purchase],reports:[],profiles:[]},fail);
    expect(await getRepeatMetrics(28,now)).toBeNull();
  });
});
