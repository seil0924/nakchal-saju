import {describe,expect,it} from 'vitest';
import {computeReport} from '../report';
import {paragraphs} from '../report-pdf';
import {CAT_INFO} from '../report-categories';
import {productPageByKey} from '../product-pages';
import {PRODUCT_GUIDES,productPrice} from '../product-guide';
import {purchaseGuide} from '../purchase-guide';

const owner={name:'테스트대표',birth:'1974-05-16',time:'08:30',clientName:'가상기관',cat:'balju'} as const;
const examples=[
  ['1980-01-02','인성','정인','91','수정 도면','60만 원','기준 자료'],
  ['1980-01-06','식상','상관','61','교육','16만 원','회당 교육 시간'],
  ['1980-01-08','재성','정재','78','납품 장소','2,400원','회당 수량'],
  ['1980-02-20','관성','편관','52','3월 31일','18만 원','검사를 요청하면'],
  ['1980-01-04','비겁','겁재','67','공동수급','1천만 원','실제 수행액'],
] as const;
const section=(client:string,level:number,pass=false,year=2026)=>computeReport({...owner,client},level,year,pass).sections[0];
const content=(html:string)=>paragraphs(html).map(p=>p.text).join(' ');
const stale=/이 발주처, 대표님과|3계|삼계|압박|한번 인정|까다로움|깐깐|곱게 봐|주도권을 쥡|수주로 이어지기 좋|이기는|undefined|NaN/;

describe('발주처 한 곳의 사주와 프리미엄 패스',()=>{
  it.each([true,false])('핵심 표시 자체로 상세 열람 권한이 달라지지 않는다 (clientCore=%s)',clientCore=>{
    const input={...owner,client:examples[0][0],clientCore};
    const single=computeReport(input,2,2026,false).sections[0];
    const pass=computeReport(input,0,2026,true).sections[0];
    expect(computeReport(input,0,2026,false).sections[0].passLock).toBe(true);
    expect(single.passLock).toBe(false);
    expect(pass.passLock).toBe(false);
    expect(pass.html).toBe(single.html);
  });
  it.each(examples)('%s 설립일의 %s 관계에 맞는 거래 사례와 질의 문장을 구분한다',(client,group,star,score,detail,amount,ask)=>{
    const free=computeReport({...owner,client},0,2026);
    expect(free.hero.big).toBe(score);
    expect(free.hero.sub).toContain('정사 일주');
    expect(free.sections).toHaveLength(1);
    const first=free.sections[0];
    expect(first).toMatchObject({mk:'處',passLock:true});
    expect(first.t).toContain('가상기관');
    expect(first.html).toContain(star);
    expect(first.html).toContain(group);
    expect(first.html).toContain('정화(丁火)');
    expect(first.html).toContain('낙찰 확률을 알 수는 없습니다');
    const paid=section(client,2);
    expect(paid.passLock).toBe(false);
    expect(first.html).toContain('class="baljulock"');
    expect(first.html).not.toMatch(/class="tkrow"|class="cwarn"|class="cyear"/);
    expect(paid.html.match(/class="tkrow"/g)).toHaveLength(3);
    expect(paid.html).toContain('class="cwarn"');
    expect(paid.html).toContain('class="cyear"');
    expect(paid.html).not.toContain('baljulock');
    expect(paid.html).toContain(first.teaser);
    expect(paid.html).toContain(detail);
    expect(paid.html).toContain(amount);
    expect(paid.html).toContain(ask);
    expect(content(paid.html)).toMatch(/가상 사례.*확인할 서류.*공식 질의에 쓸 문장 “.*”/);
    expect(JSON.stringify(free)).not.toContain(amount);
    expect(JSON.stringify(free)).not.toContain(ask);
    expect(section(client,1).html).toBe(first.html);
    expect(section(client,0,true).html).toBe(paid.html);
    expect(JSON.stringify([free.hero,first,paid])).not.toMatch(stale);
  });

  it('선택 연도에 맞춘 세운과 두 해를 비교하고 올해로 고정하지 않는다',()=>{
    const figures=content(section('1980-02-20',2).html);
    expect(figures).toMatch(/기본 궁합은 50점.*2026년.*52점/);
    expect(figures).toMatch(/2026년\(병오\).*겁재.*2027년\(정미\).*비견/);
    const changed=content(section('1980-02-20',2,false,2028).html);
    expect(changed).toMatch(/2028년\(무신\).*2029년\(기유\)/);
    expect(changed).not.toMatch(/2026년|올해/);
    const upper=content(section('1980-02-20',2,false,2100).html);
    expect(upper).toMatch(/2099년.*2100년/);
    expect(upper).not.toContain('2101년');
  });

  it('설립일로 상성을 계산하되 기관명이나 기관 분류로 실제 심사 방식을 추정하지 않는다',()=>{
    const client='1969-02-15';
    const known=computeReport({...owner,client,clientName:'한국도로공사'},2,2026).sections[0];
    expect(known.t).toContain('도로·건설');
    expect(known.html).toBe(section(client,2).html);
    expect(known.html).not.toContain('당락을 가릅니다');
    const custom=computeReport({...owner,client,clientName:'<가상기관>'},0,2026).sections[0];
    expect(custom.html+custom.teaser).not.toContain('<가상기관>');
  });

  it('발주처 상품 설명에서 한 곳 결제와 패스, 무료 조건을 구분한다',()=>{
    const page=productPageByKey('balju')!;
    const guide=PRODUCT_GUIDES.balju;
    expect(CAT_INFO.balju.price).toBe(990);
    expect(productPrice('balju')).toBe(9900);
    expect(guide.scope).toMatch(/990원.*9,900원/);
    expect(page.free.join(' ')).toContain('먼저 확인할 조건');
    expect(page.paid.join(' ')).toContain('공식 질의');
    expect(JSON.stringify([CAT_INFO.balju,guide,page,purchaseGuide.balju])).not.toMatch(stale);
  });
});
