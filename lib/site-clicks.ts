// 허용한 서비스·조작 코드만 기록한다. URL, 버튼 본문, 입력값은 전송하지 않는다.
export const destinations = {
  home:'홈', more:'전체 메뉴', myeongdang:'개운 명당', ceo:'닮은 사업가', sajang:'대표 유형',
  business:'사업운 한 장', product:'상품 상세', reading:'무료 풀이', report:'리포트',
  fortune:'운세', column:'칼럼', balju:'발주처', guide:'이용안내', pricing:'상품·가격',
  samples:'리포트 예시', find:'구매 기록 찾기', vault:'내 사주 보관함', mypage:'내 정보',
  faq:'자주 묻는 질문', contact:'문의하기', refund:'환불 안내', review:'후기', login:'로그인',
  privacy:'개인정보처리방침', terms:'이용약관', taekil:'택일', today:'오늘의 운세',
  calendar:'사업운 캘린더', compatibility:'궁합', hoesa:'회사 사주', jari:'자리 사주',
  gosa:'고사', manse:'만세력', bokchae:'복채', glossary:'용어사전', region:'지역별 안내',
  industry:'업종별 안내', why:'고민별 안내', saju:'사주 안내', saeobunse:'사업운', about:'서비스 소개',
  method:'풀이 방법', ritual:'기 모으기', full:'대표 사주 리포트', landing:'주제별 안내',
};
const products={
  sajeong:'투찰 택일', daepyo:'대표 사주', newyear:'신년 사업운', decade:'10년 대운',
  balju:'발주처', gunghap:'협정·궁합', daeun:'회사 대운', calendar:'30일 캘린더',
  calendar_year:'연간 캘린더', ijeon:'자리 사주', bigyo:'날짜 비교', taekil:'택일',
  duo:'동업자 심층 궁합', annual:'연간 사업운 분석', strategy:'종합 사업가 사주',
};
function links<K extends string,P extends string>(labels:Record<K,string>,prefix:P,caption:string) {
  return Object.fromEntries(Object.entries<string>(labels).map(([k,v])=>[prefix+k,caption+v])) as Record<`${P}${K}`,string>;
}
export const siteClicks = {
  ...links(destinations,'go_','이동 · '),
  ...links(products,'read_','무료 풀이 · '),
  ...links(products,'product_','상품 소개 · '),
  concern_contracts:'고민 선택 · 계약', concern_income:'고민 선택 · 매출과 수익', concern_continue:'고민 선택 · 사업 유지',
  concern_trust:'고민 선택 · 동업', concern_expand:'고민 선택 · 사업 확장', concern_relief:'고민 선택 · 자금 여유', concern_start:'고민 선택 · 새 사업',
  stage_starting:'예비창업자 선택', stage_running:'현직 대표 선택', sample:'예시 보기', more_choices:'다른 고민 보기',
  show_basis:'풀이 근거 펼치기·접기', calendar_mode:'달력 종류 선택', birth_mode:'생년월일 입력 방식 변경',
  birth_options:'출생 정보 더 보기', input_close:'입력창 닫기', review_input:'입력한 정보 확인', run_free:'무료 결과 확인',
  read_result:'결과 본문 읽기', edit_input:'입력 정보 수정', saved:'저장 정보 선택', choose_option:'옵션 선택',
  price_open:'유료 상품 주문 확인', pdf:'PDF 다운로드', print:'인쇄', share:'공유', copy:'복사', save_card:'결과 카드 저장', find_purchase:'구매 기록 조회',
  accord:'상세 펼치기·접기', submit_form:'양식 제출', contact_link:'전화·메일 문의',
  section:'페이지 안에서 이동', external:'외부 링크', internal:'다른 내부 링크', button:'기타 버튼',
};
export type SiteClick=keyof typeof siteClicks;
const has=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
export function destination(href:string,origin:string):SiteClick|undefined {
  let u:URL;
  try { u=new URL(href,origin); } catch { return; }
  if (['tel:','mailto:'].includes(u.protocol)) return 'contact_link';
  if (!['https:','http:'].includes(u.protocol)) return;
  if (u.origin!==origin) return 'external';
  const [,root,sub]=u.pathname.split('/');
  if (root==='admin'||root==='auth') return;
  if (root==='api') return sub==='report' && u.pathname.endsWith('/pdf')?'pdf':undefined;
  if (!root) return u.hash?'section':'go_home';
  const cat=root==='reading'?u.searchParams.get('cat'):root==='product'?sub:null;
  if(cat && has(products,cat)) return ((root==='reading'?'read_':'product_')+cat) as SiteClick;
  return has(destinations,root)?('go_'+root) as SiteClick:'internal';
}
export function classifyControl(el:Element,origin:string):SiteClick|undefined {
  if(el.matches(':disabled,[aria-disabled="true"]') || el.closest('[data-no-view],.adminroot,[data-no-track]')) return;
  const tag=el.getAttribute('data-visit-click');
  if(tag && has(siteClicks,tag)) return tag as SiteClick;
  for (const key of ['concern','stage']) {
    const value=el.getAttribute('data-'+key);
    if(value && has(siteClicks,key+'_'+value)) return (key+'_'+value) as SiteClick;
  }
  if(el instanceof HTMLAnchorElement) {
    if(el.getAttribute('href')?.startsWith('#')) return 'section';
    return destination(el.href,origin);
  }
  if(el.matches('summary')) return 'accord';
  if(el.matches('.fd-form .ct-go')) return 'find_purchase';
  if(el.matches('.bc-go,.md-start [type=submit]')) return 'run_free';
  if(el.matches('.h6-example')) return 'sample';
  if(el.matches('.h6-more-choices')) return 'more_choices';
  if(el.matches('.tiger-fold,.tiger-basis')) return 'show_basis';
  if(el.matches('.bc-date-mode')) return 'birth_mode';
  if(el.matches('.bc-cal button')) return 'calendar_mode';
  if(el.matches('.birth-extras,.rd-more')) return 'birth_options';
  if(el.matches('.bc-form [aria-label="닫기"]')) return 'input_close';
  if(el.matches('.pickbtn,.saved-birth button')) return 'saved';
  if(el.matches('.rd-result-primary')) return 'read_result';
  if(el.matches('.chapter-total,.tunlock,.tiger-follow')) return 'price_open';
  if(el.matches('.bk-download,.bk-inline')) return 'pdf';
  if(el.matches('[aria-pressed],[role=tab]')) return 'choose_option';
  if(el.matches('form,[type=submit]')) return 'submit_form';
  return 'button';
}
