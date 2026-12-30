import {it,expect,vi,beforeEach} from 'vitest';
const mocks=vi.hoisted(()=>({buyer:vi.fn(),list:vi.fn(),insert:vi.fn(),public:vi.fn()}));
vi.mock('@/lib/buyer',()=>({buyerKeyFromCookie:mocks.buyer}));
vi.mock('@/lib/store',()=>({purchasesOf:mocks.list}));
vi.mock('@/lib/reviews-db',()=>({insertReview:mocks.insert,listPublicReviews:mocks.public}));
import {GET,POST} from '@/app/api/review/route';
import {reviewProducts} from '../reviews';
import {listings} from '../offer-menu';
beforeEach(()=>{vi.resetAllMocks();mocks.insert.mockResolvedValue({ok:true});mocks.buyer.mockReturnValue('test');});
async function send(verify=true){
  const body=new URLSearchParams({nickname:'시험',biz:'기타',rating:'4',body:'구매 여부가 올바르게 처리되는지 확인하기 위한 모의 입력입니다.',verifiedBuyer:'true',source:'site_buyer_v1'});
  if(verify) body.set('checkPurchase','yes');
  const res=await POST(new Request('https://example.org/api/review',{method:'POST',body}));
  expect(res.status).toBe(303);
  expect(mocks.insert.mock.calls[0][0]).not.toHaveProperty('source');
  return mocks.insert.mock.calls[0][1];
}
it('별명은 선택이며 별점을 빼거나 허니팟을 채우면 성공 처리하지 않는다',async()=>{
  expect((await submitChoices('',true,{nickname:'',rating:''})).status).toBe(400);
  expect((await submitChoices('',true,{company:'filled'})).status).toBe(400);
  expect(mocks.insert).not.toHaveBeenCalled();
  expect((await submitChoices('',true,{nickname:'   ',rating:'1'})).status).toBe(200);
  expect(mocks.insert.mock.calls[0][0]).toMatchObject({nickname:'익명',rating:1});
});
it('직접 보낸 구매 표시는 무시하고 선택 동의가 없으면 조회하지 않는다',async()=>{
  expect(await send(false)).toBe(false);expect(mocks.list).not.toHaveBeenCalled();
});
it('결제 리포트만 구매로 인정한다',async()=>{
  for(const [reportId,item,amount,ok] of [['r1','대표 사주',3900,true],['r1','테스트',0,false],['r1','복채',500,false],[null,'이용권',9900,false]]){
    mocks.list.mockResolvedValue([{reportId,item,amount}]);
    expect(await send()).toBe(ok);mocks.insert.mockClear();
  }
});
it('조회할 수 없으면 일반 후기만 받는다',async()=>{
  mocks.list.mockRejectedValue(new Error('unavailable'));expect(await send()).toBe(false);
});

async function fromBook(id:string, optIn=true,showOwner=true) {
  const body=new URLSearchParams({nickname:'시험',rating:'2',body:'테스트를 위한 입력값이며 실제 후기가 아닙니다.',reportId:id,verifiedBuyer:'true',source:'site_buyer_daepyo_v1'});
  if(optIn)body.set('checkPurchase','yes');
  if(showOwner)body.set('showOwner','yes');
  return POST(new Request('https://example.org/api/review',{method:'POST',body,headers:{accept:'application/json'}}));
}

it('책 안의 동의는 그 책의 구매와 대조하며 주문 번호는 저장하지 않는다',async()=>{
  mocks.list.mockResolvedValue([{reportId:'owner',item:'대표 사주',amount:3900},{reportId:'other',item:'운세 달력',amount:990}]);
  for(const [id,optIn,showOwner,verified,badge] of [
    ['owner',true,true,true,true],['owner',true,false,true,false],['other',true,true,true,false],['owner',false,true,false,false],
  ] as const){
    mocks.list.mockClear();mocks.insert.mockClear();
    expect((await fromBook(id,optIn,showOwner)).status).toBe(200);
    expect(mocks.list.mock.calls.length).toBe(Number(optIn));
    const [row,checked,owner]=mocks.insert.mock.calls[0];
    expect([checked,owner]).toEqual([verified,badge]);
    expect(Object.keys(row).sort()).toEqual(['biz','body','nickname','rating']);
    expect(row.rating).toBe(2);
  }
});
it('다른 책을 샀거나 결제 확인이 안 되면 동의한 표시를 몰래 바꾸지 않는다',async()=>{
  mocks.list.mockResolvedValue([{reportId:'else',item:'대표 사주',amount:3900},{reportId:'r1',item:'복채',amount:3900}]);
  expect((await fromBook('r1')).status).toBe(409);
  mocks.list.mockRejectedValue(new Error('unavailable'));
  expect((await fromBook('else')).status).toBe(409);
  expect(mocks.insert).not.toHaveBeenCalled();
});

function submitChoices(choice:string, inline=true,extra:Record<string,string>={}) {
  const body = new URLSearchParams({
    nickname:'시험',rating:'1',body:'상품 게시 동의 검증을 위한 테스트 입력입니다.',checkPurchase:choice,
    reportId:'private-report',source:'site_buyer_daepyo_v2',product:'daepyo',buyerPhone:'private-phone',
    biz:'전기공사',concern:'private-text',value:'매우 아쉬워요',difference:'차이가 크지 않았어요',
    ...extra,
  });
  return POST(new Request('https://example.org/api/review',{method:'POST',body,headers:inline ? {accept:'application/json'} : {}}));
}

it.each(reviewProducts)('%s 상품 게시 동의는 일치하는 유료 결제와 함께 검증한다',async product=>{
  mocks.list.mockResolvedValue([{reportId:'private-report',amount:990,item:listings[product].name}]);
  expect((await submitChoices('publish:'+product)).status).toBe(200);
  const [entry,verified,,published]=mocks.insert.mock.calls[0];
  expect([verified,published]).toEqual([true,product]);
  expect(entry.body).toContain('가격 대비 만족도 · 매우 아쉬워요');
  expect(entry.body).toContain('무료와 비교 · 차이가 크지 않았어요');
  expect(entry.biz).toBe('전기공사');
  expect(JSON.stringify(entry)).not.toMatch(/private-|site_buyer|reportId|buyerPhone/);
});

it('일반 후기 폼에서도 최근 주문 대신 동의한 상품의 실제 구매를 찾는다',async()=>{
  mocks.list.mockResolvedValue([{reportId:'other',amount:6900,item:listings.annual.name},{reportId:'first',amount:4900,item:listings.daepyo.name}]);
  const result=await submitChoices('publish:daepyo',false);
  expect(result.headers.get('location')).toContain('sent=1');
  expect(mocks.insert.mock.calls[0][3]).toBe('daepyo');
});

it('다른 리포트, 다른 상품, 구판, 0원, 미확인은 상품별 후기 접수를 막는다',async()=>{
  mocks.list.mockResolvedValue([
    {reportId:'other',amount:4900,item:listings.daepyo.name},
    {reportId:'private-report',amount:6900,item:listings.annual.name},
    {reportId:'private-report',amount:3900,item:'대표 사주'},
    {reportId:'private-report',amount:0,item:listings.daepyo.name},
  ]);
  expect((await submitChoices('publish:daepyo')).status).toBe(409);
  mocks.list.mockRejectedValue(new Error('offline'));
  expect((await submitChoices('publish:daepyo',false)).headers.get('location')).toContain('err=');
  expect(mocks.insert).not.toHaveBeenCalled();
});

it('구매 확인만 동의하거나 허용하지 않은 상품을 보내도 상품별 게시는 하지 않는다',async()=>{
  mocks.list.mockResolvedValue([{reportId:'private-report',amount:4900,item:listings.daepyo.name}]);
  await submitChoices('yes');
  await submitChoices('publish:unknown');
  await submitChoices('');
  expect(mocks.list).toHaveBeenCalledTimes(1);
  expect(mocks.insert.mock.calls.map(([,verified,,product])=>[verified,product])).toEqual([[true,undefined],[false,undefined],[false,undefined]]);
});

const form={readChapter:'3장 · 금전운',freeDifference:'두 번째 답변을 점검하는 시험 입력입니다.',source:'site_buyer_daepyo_v3'};

it('같은 유료 책을 구매하고 별도 공개 동의를 선택한 경우에만 두 답을 함께 보낸다',async()=>{
  mocks.list.mockResolvedValue([{reportId:'private-report',amount:4900,item:listings.daepyo.name}]);
  expect((await submitChoices('publish:daepyo',true,form)).status).toBe(200);
  expect(mocks.insert.mock.calls[0][4]).toBeUndefined();
  expect(JSON.stringify(mocks.insert.mock.calls[0])).not.toContain(form.freeDifference);
  expect((await submitChoices('publish:daepyo',true,{...form,publishCase:'yes'})).status).toBe(200);
  const call=mocks.insert.mock.calls[1];
  expect(call.slice(1)).toEqual([true,false,'daepyo',{chapter:form.readChapter,difference:form.freeDifference},false]);
  expect(JSON.stringify(call)).not.toMatch(/private-|site_buyer|reportId|buyerPhone/);
});

it('별도 공개 요청에 필요한 구매 확인, 두 답, 책이나 상품이 빠지면 접수하지 않는다',async()=>{
  const consent={...form,publishCase:'yes'};
  mocks.list.mockResolvedValue([{reportId:'private-report',amount:4900,item:listings.daepyo.name}]);
  for(const extra of [{readChapter:''},{readChapter:'3장 · 개인별 제목'},{readChapter:'0장'},{freeDifference:'  '},
    {freeDifference:'검증용 https://example.org'},{freeDifference:'테'.repeat(181)},{reportId:''}])
    expect((await submitChoices('publish:daepyo',true,{...consent,...extra})).status).toBe(400);
  for(const opt of ['yes','','publish:unknown'])expect((await submitChoices(opt,true,consent)).status).toBe(400);
  expect((await submitChoices('publish:daepyo',false,consent)).headers.get('location')).toContain('err=');
  expect((await submitChoices('publish:daepyo',true,{...consent,reportId:'another'})).status).toBe(409);
  expect((await submitChoices('publish:solo',true,consent)).status).toBe(409);
  expect(mocks.insert).not.toHaveBeenCalled();
});

it('공개 조회는 해당 상품의 동의한 답 두 개와 별명·별점·구매 배지만 전달한다',async()=>{
  const request=()=>GET(new Request('https://example.org/api/review?product=daepyo'));
  expect((await GET(new Request('https://example.org/api/review?product=unknown'))).status).toBe(400);
  expect(mocks.public).not.toHaveBeenCalled();
  const approved={product:'daepyo',verifiedBuyer:true,nickname:'시험',rating:2,caseAnswers:{chapter:form.readChapter,difference:form.freeDifference}};
  for(const rows of [[],[{...approved,product:'solo'}],[{...approved,verifiedBuyer:false}],[{...approved,caseAnswers:undefined}]]){
    mocks.public.mockResolvedValue({rows});
    expect(await (await request()).json()).toEqual({review:null});
  }
  mocks.public.mockResolvedValue({rows:[{...approved,id:1,source:'private-source',biz:'private-biz',body:'private-text'}]});
  const response=await request();
  expect(mocks.public).toHaveBeenCalledWith(1,true,['daepyo']);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({review:approved});
  expect(mocks.buyer).not.toHaveBeenCalled();
});

it('선택 응답은 결제한 상품과 명시적 노출 동의, 허용된 선택지가 모두 있어야 상품에 표시한다',async()=>{
  mocks.list.mockResolvedValue([{reportId:'private-report',amount:4900,item:listings.daepyo.name}]);
  const consent={publishAnswers:'yes'};
  expect((await submitChoices('publish:daepyo',true,{...consent,reportId:'wrong'})).status).toBe(409);
  expect((await submitChoices('publish:annual',true,consent)).status).toBe(409);
  expect((await submitChoices('yes',true,consent)).status).toBe(400);
  expect((await submitChoices('publish:daepyo',true,{...consent,publishCase:'yes',...form})).status).toBe(400);
  expect((await submitChoices('publish:daepyo',true,{...consent,value:'',difference:'입력 조작'})).status).toBe(400);
  expect(mocks.insert).not.toHaveBeenCalled();
  expect((await submitChoices('publish:daepyo',true,consent)).status).toBe(200);
  expect((await submitChoices('publish:daepyo',false,consent)).headers.get('location')).toContain('sent=1');
  for(const call of mocks.insert.mock.calls)expect(call.slice(1)).toEqual([true,false,'daepyo',undefined,true]);
  const selected={product:'daepyo',verifiedBuyer:true,nickname:'모의 입력',rating:1,publicAnswers:[{topic:'가격 대비 만족도',value:'매우 아쉬워요'}]};
  mocks.public.mockResolvedValue({rows:[{...selected,source:'private-source',biz:'private-biz',body:'private-text'}]});
  expect(await (await GET(new Request('https://example.org/api/review?product=daepyo'))).json()).toEqual({review:selected});
});

it('별명과 본문, 자유 답변에 적은 전화번호·생년월일·이메일·개인 링크를 접수하지 않는다',async()=>{
  for(const value of ['010-0000-0000','０１０ ００００ ００００','010.0000.0000','19760504','1976-05-04','76년 5월 4일','1976. 5. 4.',
    '생일은 760504','example@test.invalid','/report/private?t=test']){
    for(const extra of [{nickname:value},{body:'개인정보 차단 모의 검증 '+value},{...form,publishCase:'yes',freeDifference:'개인정보 차단 모의 검증 '+value}]){
      expect((await submitChoices('publish:daepyo',true,extra)).status,value).toBe(400);
    }
  }
  expect(mocks.insert).not.toHaveBeenCalled();
  expect(mocks.list).not.toHaveBeenCalled();
});
