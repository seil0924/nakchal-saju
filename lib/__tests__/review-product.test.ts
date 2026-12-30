import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {it,expect,vi,beforeAll,afterAll} from 'vitest';
import {reviewBadge,reviewProducts,reviewQuestions} from '../reviews';
import {listings} from '../offer-menu';
import {insertReview,listPublicReviews,reviewProof} from '../reviews-db';
import ReviewQuestions from '@/app/_components/ReviewQuestions';
import ReviewStrip from '@/app/_components/ReviewStrip';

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

it.each(reviewProducts)('%s 동의는 승인 대기로 접수하고 상품별로 승인한 후기만 조회한다',async key=>{
  testDb.insert.mockResolvedValue({error:null});
  const entry={nickname:'시험',biz:'',rating:2,body:'테스트 입력'};
  await insertReview(entry,true,false,key);
  const source='site_buyer_'+key+'_v2';
  expect(testDb.insert).toHaveBeenLastCalledWith({...entry,biz:null,approved:false,source});
  testDb.limit.mockResolvedValue({data:[{...entry,source}],error:null});
  const response=await listPublicReviews(1,true,[key]);
  expect(testDb.eq).toHaveBeenLastCalledWith('approved',true);
  expect(testDb.in).toHaveBeenLastCalledWith('source',[source]);
  expect(response.rows[0]).toMatchObject({product:key,verifiedBuyer:true,verifiedOwner:key==='daepyo'});
  expect(response.rows[0]).not.toHaveProperty('source');
  expect(reviewBadge(response.rows[0])).toBe(listings[key].name+' 구매 확인');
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
  testDb.limit.mockResolvedValue({data:[{id:1,nickname:'시험',rating:1,body:'테스트 입력',source:'site_buyer_annual_v2'}],error:null});
  const html=renderToStaticMarkup(await ReviewStrip({products:['annual']}));
  expect(html).toContain('한 해 사업운 구매 확인');
  expect(html).toContain('★☆☆☆☆');
  expect(html).not.toContain('site_buyer');
});
