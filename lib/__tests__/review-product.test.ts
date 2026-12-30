import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {it,expect,vi,beforeAll,afterAll} from 'vitest';
import {publicChapter,reviewBadge,reviewBody,reviewProducts,reviewQuestions} from '../reviews';
import {listings} from '../offer-menu';
import {insertReview,listPublicReviews,reviewProof} from '../reviews-db';
import ReviewQuestions from '@/app/_components/ReviewQuestions';
import ReviewStrip from '@/app/_components/ReviewStrip';
import ReviewCase from '@/app/_components/ReviewCase';

beforeAll(()=>{vi.stubGlobal('React',React);});
afterAll(()=>{vi.unstubAllGlobals();});

const testDb=vi.hoisted(()=>({
  from:vi.fn().mockReturnThis(), select:vi.fn().mockReturnThis(), eq:vi.fn().mockReturnThis(),
  in:vi.fn().mockReturnThis(), order:vi.fn().mockReturnThis(), range:vi.fn(), insert:vi.fn(),
}));
vi.mock('@/lib/supabase/admin',()=>({adminEnabled:()=>true,supabaseAdmin:()=>testDb}));

it('기존 후기는 구매 표시는 유지하되 현재 상품의 게시 동의로 해석하지 않는다',()=>{
  for(const [source,label] of [['site_buyer_v1','리포트 구매 확인'],['site_buyer_daepyo_v1','대표 사주 구매 확인'],['전화','일반 이용 후기'],['site_buyer_fake_v2','일반 이용 후기']]){
    const proof=reviewProof(source);
    expect(proof.product).toBeUndefined();
    expect(reviewBadge(proof)).toBe(label);
  }
});

const answers={chapter:'2장',difference:'비교 답변을 검사하기 위한 시험 입력입니다.'};
it.each(reviewProducts)('%s 상품명 공개와 구매 안내에 두 답변을 싣는 동의를 분리한다',async key=>{
  testDb.insert.mockResolvedValue({error:null});
  const entry={nickname:'시험',biz:'',rating:2,body:'테스트 입력'};
  await insertReview(entry,true,false,key);
  const source='site_buyer_'+key+'_v2';
  expect(testDb.insert).toHaveBeenLastCalledWith({...entry,biz:null,approved:false,source});
  testDb.range.mockResolvedValue({data:[{...entry,source,approved:true}],error:null});
  const response=await listPublicReviews(1,true);
  expect(testDb.eq).toHaveBeenLastCalledWith('approved',true);
  expect(testDb.in).toHaveBeenLastCalledWith('source',expect.arrayContaining([source]));
  expect(response.rows[0]).toMatchObject({product:key,verifiedBuyer:true,verifiedOwner:key==='daepyo'});
  expect(response.rows[0]).not.toHaveProperty('source');
  expect(reviewBadge(response.rows[0])).toBe(listings[key].name+' 구매 확인');
  expect((await listPublicReviews(1,true,[key])).rows).toEqual([]);

  await insertReview(entry,true,false,key,answers);
  const submitted=testDb.insert.mock.calls.at(-1)[0];
  expect(submitted).toMatchObject({source:'site_buyer_'+key+'_v3',approved:false});
  testDb.range.mockResolvedValue({data:[submitted],error:null});
  expect((await listPublicReviews(1,true,[key])).rows).toEqual([]);
  testDb.range.mockResolvedValue({data:[{...submitted,approved:true}],error:null});
  const cases=await listPublicReviews(1,true,[key]);
  expect(testDb.in).toHaveBeenLastCalledWith('source',[submitted.source,'site_buyer_'+key+'_v4']);
  expect(cases.rows).toHaveLength(1);
  expect(cases.rows[0]).toMatchObject({product:key,verifiedBuyer:true,caseAnswers:answers,rating:2});
  expect(cases.rows[0]).not.toHaveProperty('source');
  expect(cases.rows[0]).not.toHaveProperty('approved');
});

it('개인화 제목은 장 번호만 보내고 고정된 공개 목차는 제목도 보낸다',()=>{
  expect(publicChapter(0,'비공개 제목')).toBe('1장');
  expect(publicChapter(4,'계약운')).toBe('5장 · 계약운');
  expect(publicChapter(8,'90일 자금 계획')).toBe('9장 · 90일 자금 계획');
});

it('구매 표시 컬럼을 조회할 수 없으면 상품 화면에 일반 후기를 대신 넣지 않는다',async()=>{
  testDb.range.mockClear().mockResolvedValue({data:null,error:{message:'missing source'}});
  expect((await listPublicReviews(1,true,['daepyo'])).rows).toEqual([]);
  expect(testDb.range).toHaveBeenCalledTimes(1);
});

it('이용 후기와 책 안의 일곱 질문은 선택 사항이고 일반 후기가 기본이다',()=>{
  expect(reviewQuestions.map(q=>q.label)).toEqual([
    '어떤 고민으로 구매하셨나요?','무료 풀이와 비교했을 때 어떤 점이 달랐나요?','가장 인상 깊었던 내용은 무엇인가요?',
    '사업을 돌아보는 데 도움이 된 부분이 있나요?','가격 대비 만족도는 어떠셨나요?',
  ]);
  const form=renderToStaticMarkup(createElement(ReviewQuestions,{}));
  const book=renderToStaticMarkup(createElement(ReviewQuestions,{book:listings.daepyo.name}));
  for(const html of [form,book]) {
    expect(html.match(/<select/g)).toHaveLength(7);
    for(const q of reviewQuestions)expect(html).toContain(q.label);
    expect(html).toContain('value="" selected="">일반 이용 후기');
    expect(html).not.toContain('required=');
    expect(html).toContain('publish:daepyo');
  }
  expect(form).toContain('publish:annual');
  expect(book).not.toContain('publish:annual');
});

it('선택 답변 공개에 따로 동의한 승인 후기만 상품에 싣고 기존 배지·두 답변과 섞지 않는다',async()=>{
  const form=new FormData();
  for(const q of reviewQuestions)form.set(q.name,q.choices[0]);
  const entry={nickname:'모의 입력',biz:'기타',rating:1,body:reviewBody('후기 본문 공개 범위 시험',form)};
  testDb.insert.mockClear().mockResolvedValue({error:null});
  expect((await insertReview(entry,false,false,'solo',undefined,true)).ok).toBe(false);
  expect((await insertReview(entry,true,false,undefined,undefined,true)).ok).toBe(false);
  expect((await insertReview(entry,true,false,'solo',answers,true)).ok).toBe(false);
  expect(testDb.insert).not.toHaveBeenCalled();
  expect((await insertReview(entry,true,false,'solo',undefined,true)).ok).toBe(true);
  const saved=testDb.insert.mock.calls[0][0];
  expect(saved).toMatchObject({approved:false,source:'site_buyer_solo_v4'});
  const approved={...saved,approved:true};
  for(const row of [saved,{...approved,source:'site_buyer_solo_v2'},{...approved,source:'site_buyer_solo_v3'},
    {...approved,source:'site_buyer_strategy_v4'},{...approved,body:entry.body+'\n가격 대비 만족도 · 위조한 문구'},
    {...approved,nickname:'010-0000-0000'},{...approved,body:'1976년 5월 4일 '+entry.body}]){
    testDb.range.mockResolvedValue({data:[row],error:null});
    expect(await ReviewStrip({products:['solo']})).toBeNull();
  }
  testDb.range.mockResolvedValue({data:[approved],error:null});
  const html=renderToStaticMarkup(await ReviewStrip({products:['solo']}));
  expect(html).toContain('대표 세트 1인 구매 확인');
  for(const q of reviewQuestions)expect(html).toContain(q.choices[0]);
  expect(html).not.toMatch(/후기 본문 공개 범위 시험|기타|직접 읽은 장|site_buyer/);
});

it('별점과 무관하게 구체적인 상품, 무료 차이, 사업 고민, 일반 순으로 화면 건수 제한 전에 정렬한다',async()=>{
  const row={approved:true,source:'site_buyer_daepyo_v4',rating:5,nickname:'모의 입력'};
  const rows=[
    {...row,id:4,body:'시험\n\n가격 대비 만족도 · 만족해요'},
    {...row,id:3,body:'시험\n\n고민 · 남는 돈'},
    {...row,id:2,body:'시험\n\n무료와 비교 · 무료 풀이가 더 좋았어요'},
    {...row,id:1,body:'시험\n\n기억에 남은 내용 · 거래 사례와 질문',rating:1},
  ];
  testDb.range.mockResolvedValue({data:rows,error:null});
  expect((await listPublicReviews(4)).rows.map(r=>r.id)).toEqual([1,2,3,4]);
  expect((await listPublicReviews(2,true)).rows.map(r=>r.id)).toEqual([1,2]);
  expect((await listPublicReviews(1,true,['daepyo'])).rows.map(r=>r.id)).toEqual([1]);
  testDb.range.mockResolvedValueOnce({data:Array(200).fill(rows[0]),error:null}).mockResolvedValueOnce({data:rows.slice(3),error:null});
  expect((await listPublicReviews(1,true,['daepyo'])).rows.map(r=>r.id)).toEqual([1]);
  expect(testDb.range).toHaveBeenLastCalledWith(200,399);
});

it('상품 안내는 승인된 후기가 없으면 숨고 실제 별점과 해당 상품만 표시한다',async()=>{
  testDb.range.mockResolvedValue({data:[],error:null});
  expect(await ReviewStrip({products:['annual']})).toBeNull();
  const entry={id:1,nickname:'시험',rating:1,body:'원문 시험 입력\n\n직접 읽은 장 · 2장\n무료와 달랐던 점 · '+answers.difference,source:'site_buyer_annual_v3',approved:true};
  for(const row of [
    {...entry,approved:false},{...entry,source:'site_buyer_annual_v2'},{...entry,source:'site_buyer_v1'},
    {...entry,source:'전화'},{...entry,source:'site_buyer_solo_v3'},
    {...entry,body:'시험 입력\n\n무료와 비교 · 시기를 더 자세히 봤어요\n기억에 남은 내용 · 사업 성향'},
    {...entry,body:entry.body.replace('2장','')},{...entry,body:entry.body.replace(answers.difference,'')},
  ]){
    testDb.range.mockResolvedValue({data:[row],error:null});
    expect(await ReviewStrip({products:['annual']})).toBeNull();
  }
  testDb.range.mockResolvedValue({data:[entry],error:null});
  const html=renderToStaticMarkup(await ReviewStrip({products:['annual']}));
  expect(html).toContain('한 해 사업운 구매 확인');
  expect(html).toContain('★☆☆☆☆');
  expect(html).toContain(answers.chapter);
  expect(html).toContain(answers.difference);
  expect(html).not.toContain('원문 시험 입력');
  expect(html).not.toContain('site_buyer');
});

it('세트와 단품 후기의 표시 위치를 혼용하지 않는다',()=>{
  const review={nickname:'시험',rating:3,verifiedBuyer:true,product:'solo' as const,caseAnswers:answers};
  expect(ReviewCase({review,product:'strategy'})).toBeNull();
  expect(ReviewCase({review,product:'daepyo'})).toBeNull();
  expect(ReviewCase({review:{...review,verifiedBuyer:false},product:'solo'})).toBeNull();
  expect(ReviewCase({review:{...review,caseAnswers:undefined},product:'solo'})).toBeNull();
  expect(renderToStaticMarkup(createElement(ReviewCase,{review,product:'solo'}))).toContain('대표 세트 1인 구매 확인');
});
