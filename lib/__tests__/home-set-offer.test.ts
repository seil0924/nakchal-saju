import React,{createElement,type ReactNode} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {usePathname} from 'next/navigation';
import HomePurchase from '@/app/_components/HomePurchase';
import {observeSetOffer} from '@/app/_components/HomeSetOffer';
import {useReports} from '@/app/_components/ReadingHistory';
import {recordAction} from '../visit-client';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {freeConcerns} from '../owner-consult';
import {ownerConcerns,type OwnerConcern} from '../owner-concern';
import {ownerOffers} from '../owner-offer';
import type {VaultItem} from '../vault';

const link='/product/strategy#strategy-credit';
let click:(()=>void)|undefined;
const {order}=vi.hoisted(()=>({order:{pending:false}}));
vi.mock('next/navigation',()=>({usePathname:vi.fn()}));
vi.mock('next/link',()=>({
  default:({href,children,onClick}:{href:string;children:ReactNode;onClick?:()=>void})=>{
    if(href===link)click=onClick;
    return createElement('a',{href},children);
  },
}));
vi.mock('@/app/_components/ReadingHistory',async original=>({
  ...await original<typeof import('@/app/_components/ReadingHistory')>(),useReports:vi.fn(),
}));
vi.mock('@/app/_components/DirectOrder',()=>({
  default:({children}:{children:(open:()=>void,pending:boolean)=>ReactNode})=>children(()=>{},order.pending),
}));
vi.mock('@/app/_components/FunnelObserver',()=>({default:({children}:{children:ReactNode})=>children}));
vi.mock('../visit-client',()=>({recordAction:vi.fn()}));
vi.mock('next/dynamic',()=>({default:()=>()=>null}));

const input={birth:'1976-05-18',cal:'solar',leap:false,ownerStage:'running'} as const;
const journey={source:'home',cat:'daepyo',id:'a'.repeat(32),ownerStage:'running',edition:4} as const;
const chart=chartFromBirth(input.birth,null);
const day='2026-12-30';
const readings=freeConcerns(chart,ownerCycle(input,chart,day),day,'running');
const solo:VaultItem={id:'one',cat:'strategy',label:'대표 세트 1인',solo:true,unlocked:true,when:1};
const render=(id:OwnerConcern='income')=>renderToStaticMarkup(createElement(HomePurchase,{
  id:'owner',input,journey,reading:readings[id],boss:false,topic:'사업',focusId:'card-business',onReturn:()=>{},
  preview:{cat:'daepyo',sectionMk:'方',question:'',reason:'',excerptTitle:'',excerpt:'',next:[]},
  review:{id:1,biz:'기타',nickname:'테스트',rating:5,body:'',created_at:day,verifiedBuyer:true,product:'daepyo',
    publicAnswers:[{topic:'고민',value:'남는 돈'}]},
}));
beforeEach(()=>{
  vi.stubGlobal('React',React);
  vi.mocked(usePathname).mockReturnValue('/');
  vi.mocked(useReports).mockReturnValue([]);
  order.pending=false;
  click=undefined;
});
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();});

describe('홈 무료 풀이의 1인 세트 안내',()=>{
  it('일곱 고민의 단품 버튼과 결제 안내, 확인된 후기 다음에 상세 링크 하나만 보인다',()=>{
    for(const {id} of ownerConcerns){
      const html=render(id);
      const order=[ownerOffers[id][1],'<strong>4,900원</strong>','자동결제 없음','대표 사주 10년 구매 확인','data-set-offer=','올해 사업운과 자금 계획도 궁금하시다면?',link];
      const offer=html.slice(html.indexOf('class="tiger-follow"'));
      const offsets=order.map(text=>offer.indexOf(text));
      expect(offsets.every((at,i)=>at>=0&&(!i||at>offsets[i-1]))).toBe(true);
      expect(html.split(link)).toHaveLength(2);
      const section=html.slice(html.indexOf('data-set-offer='),html.lastIndexOf('</aside>'));
      expect(section.match(/<a /g)).toHaveLength(1);
      expect(section).not.toMatch(/<button|<table|<dialog|<form/);
      for(const t of ['대표 사주 10년 + 한 해 사업운 + 90일 자금 계산표','대표 세트 1인','9,900원','1,900원 절약','같은 대표의 4,900원 구매 기록','5,000원 추가','구매 기록과 주문 조건'])expect(section).toContain(t);
    }
    expect(useReports).toHaveBeenCalledTimes(7);
    expect(recordAction).not.toHaveBeenCalled();
    click!();
    expect(recordAction).toHaveBeenCalledTimes(1);
    expect(recordAction).toHaveBeenCalledWith('set_offer_click',{reading:journey.id,stage:'running'});
  });
  it('결제한 1인·동업자 포함 세트는 다시 열거나 보관함으로 간다',()=>{
    const full={...solo,id:'both',label:'대표 세트 동업자 포함',solo:false};
    for(const item of [solo,full]){
      vi.mocked(useReports).mockReturnValue([item]);
      const html=render();
      expect(html).not.toContain(link);
      expect(html).toContain('href="/report/'+item.id+'"');
    }
    vi.mocked(useReports).mockReturnValue([solo,full]);
    expect(render()).toContain('보관함에서 구매한 풀이 2건 확인하기');
    vi.mocked(useReports).mockReturnValue([{...solo,unlocked:false}]);
    expect(render()).toContain(link);
  });
  it('다른 페이지의 무료 카드, 보관함 조회 중, 결제 확인 중에는 세트를 제안하지 않는다',()=>{
    vi.mocked(usePathname).mockReturnValue('/landing/income');
    expect(render()).not.toContain(link);
    vi.mocked(usePathname).mockReturnValue('/');
    vi.mocked(useReports).mockReturnValue(undefined);
    expect(render()).not.toContain(link);
    vi.mocked(useReports).mockReturnValue([]);
    order.pending=true;
    const html=render();
    expect(html).toContain('결제 상태 확인하기');
    expect(html).not.toContain(link);
  });
  it('화면에 실제로 보인 뒤 익명 풀이 한 건을 한 번만 기록하고, 이탈한 결과는 기록하지 않는다',()=>{
    let notify:(ratio:number)=>void;
    let modal=true;
    const doc=Object.assign(new EventTarget(),{visibilityState:'hidden',querySelector:()=>modal?{}:null});
    vi.stubGlobal('document',doc);
    vi.stubGlobal('IntersectionObserver',class {
      constructor(cb:(rows:Partial<IntersectionObserverEntry>[])=>void){
        notify=ratio=>cb([{isIntersecting:ratio>0,intersectionRatio:ratio}]);
      }
      observe(){}
      disconnect(){}
    });
    const target={} as HTMLElement;
    observeSetOffer(target,journey.id,'running');
    notify!(1);
    doc.visibilityState='visible';
    doc.dispatchEvent(new Event('visibilitychange'));
    notify!(0.1);
    modal=false;
    doc.dispatchEvent(new Event('focusin'));
    expect(recordAction).not.toHaveBeenCalled();
    notify!(0.5);notify!(1);
    expect(recordAction).toHaveBeenCalledTimes(1);
    expect(recordAction).toHaveBeenCalledWith('set_offer_view',{reading:journey.id,stage:'running'});
    const stop=observeSetOffer(target,'b'.repeat(32),'starting');
    stop!();notify!(1);
    expect(recordAction).toHaveBeenCalledTimes(1);
  });
});
