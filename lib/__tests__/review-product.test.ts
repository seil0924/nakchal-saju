import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {it,expect,vi,beforeAll,afterAll} from 'vitest';
import {publicChapter,reviewBadge,reviewProducts,reviewQuestions} from '../reviews';
import {listings} from '../offer-menu';
import {insertReview,listPublicReviews,reviewProof} from '../reviews-db';
import ReviewQuestions from '@/app/_components/ReviewQuestions';
import ReviewStrip from '@/app/_components/ReviewStrip';
import ReviewCase from '@/app/_components/ReviewCase';

beforeAll(()=>{vi.stubGlobal('React',React);});
afterAll(()=>{vi.unstubAllGlobals();});

const testDb=vi.hoisted(()=>({
  from:vi.fn().mockReturnThis(), select:vi.fn().mockReturnThis(), eq:vi.fn().mockReturnThis(),
  in:vi.fn().mockReturnThis(), order:vi.fn().mockReturnThis(), limit:vi.fn(), insert:vi.fn(),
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
  testDb.limit.mockResolvedValue({data:[{...entry,source,approved:true}],error:null});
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
  testDb.limit.mockResolvedValue({data:[submitted],error:null});
  expect((await listPublicReviews(1,true,[key])).rows).toEqual([]);
  testDb.limit.mockResolvedValue({data:[{...submitted,approved:true}],error:null});
  const cases=await listPublicReviews(1,true,[key]);
  expect(testDb.in).toHaveBeenLastCalledWith('source',[submitted.source]);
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
  testDb.limit.mockClear().mockResolvedValue({data:null,error:{message:'missing source'}});
  expect((await listPublicReviews(1,true,['daepyo'])).rows).toEqual([]);
  expect(testDb.limit).toHaveBeenCalledTimes(1);
});

it('이용 후기와 책 안의 일곱 질문은 선택 사항이고 일반 후기가 기본이다',()=>{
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

it('상품 안내는 승인된 후기가 없으면 숨고 실제 별점과 해당 상품만 표시한다',async()=>{
  testDb.limit.mockResolvedValue({data:[],error:null});
  expect(await ReviewStrip({products:['annual']})).toBeNull();
  const entry={id:1,nickname:'시험',rating:1,body:'원문 시험 입력\n\n직접 읽은 장 · 2장\n무료와 달랐던 점 · '+answers.difference,source:'site_buyer_annual_v3',approved:true};
  for(const row of [
    {...entry,approved:false},{...entry,source:'site_buyer_annual_v2'},{...entry,source:'site_buyer_v1'},
    {...entry,source:'전화'},{...entry,source:'site_buyer_solo_v3'},
    {...entry,body:'시험 입력\n\n무료와 비교 · 시기를 더 자세히 봤어요\n기억에 남은 내용 · 사업 성향'},
    {...entry,body:entry.body.replace('2장','')},{...entry,body:entry.body.replace(answers.difference,'')},
  ]){
    testDb.limit.mockResolvedValue({data:[row],error:null});
    expect(await ReviewStrip({products:['annual']})).toBeNull();
  }
  testDb.limit.mockResolvedValue({data:[entry],error:null});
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
