import { siteClicks } from './site-clicks';
// 블로그 글 코드와 동작 종류 외에 링크 원문, 입력값, 좌표, 버튼 문구는 받지 않는다.
const december = ["팔공산 갓바위","칠장사","인왕산 선바위","해동용궁사","석모도 보문사","마이산 탑사","향일암","호미곶","낙산사"];
const january = (id:string) => /^spot(?:0[1-9]|[1-3][0-9]|4[0-2])$/.test(id);
export function validPost(id:unknown):id is string {
  return typeof id==='string' && (january(id) || /^dec0[1-9]$/.test(id));
}
export function blogPost(search:string, hash:string) {
  const p=new URLSearchParams(search);
  if(p.get('utm_source')!=='naver_blog') return;
  const id=p.get('utm_content') || '';
  if(p.get('utm_campaign')==='md2701' && january(id)) return id;
  if(!p.has('utm_campaign') && !p.has('utm_content')) {
    const i=december.indexOf(new URLSearchParams(hash.slice(1)).get('spot') || '');
    if(i>=0) return 'dec0'+(i+1);
  }
}
export const clicks = {
  ...siteClicks,
  set_offer_click:'홈 무료 결과에서 대표 세트 상세보기',
  offer_jump:'4,900원 상세 안내로 이동', sample_open:'유료 예시 펼침',
  spot_close:'명당 상세 닫기', visit_date:'내 생년월일로 방문일 찾기', nearby:'이곳 주변 보기',
  kakao_map:'카카오맵 열기', story:'이야기 출처 보기', share_spot:'명당 링크 공유',
  mine:'내 명당 찾기', ranking:'전국 순위', map:'전국 지도', marker:'지도 핀 선택', spot_detail:'명당 상세 열기',
  search_spot:'명당 검색', filter_spot:'지도·순위 필터', more_spots:'명당 더 보기', weekend:'주말만 보기 변경',
  birth_submit:'생년월일로 계속', birth_saved:'저장한 생일로 계속', birth_edit:'생년월일 수정',
  wish:'소원 선택', wish_edit:'소원 변경', near_top:'가까운 명당 TOP 3', near_map:'가까운 지도 펼치기',
  location:'현재 위치 사용', region:'거리 기준 변경', top_retry:'추천 다시 불러오기',
  top_cta:'명당 1위 주문 확인', check_again:'결제 다시 확인', find_order:'구매 기록 찾기',
  next_year:'신년운세 보기', next_decade:'대운 보기', bridge_click:'추천 풀이 선택',
  checkout_close:'주문창 닫기', order_submit:'결제 요청',
};
export const stages = {
  set_offer_view:'홈 무료 결과에서 세트 안내 노출', review_open:'구매 후기 작성 시작', review_done:'구매 후기 등록 완료',
  owner_v3:'개인화 대표 풀이 시작', birth_start:'생년월일 입력 시작', birth_complete:'생년월일 확인 완료', solo_move:'1인 세트 입력 화면 진입', trait_open:'상세 기질 펼침', sample_view:'유료 예시 본문 노출',
  buyer_start:'주문자 정보 입력 시작', card_window:'카드 결제창 호출',
  stage_missing:'사업 단계 선택 필요', input_invalid:'입력 정보 확인 필요', review_view:'입력 내용 확인 화면',
  entry_result:'첫 결과 표시', input_view:'풀이 입력 화면', free_result:'무료 결과 표시', preview_view:'유료 안내 노출',
  checkout_open:'주문창 열림', buyer_invalid:'주문자 정보 확인 필요', consent_missing:'필수 동의 누락',
  report_error:'리포트 생성 오류', prepare_error:'주문 준비 오류', window_error:'결제창 오류',
  approval_error:'승인 확인 오류', duplicate:'기존 구매 안내', covered:'이용권 적용',
  payment_start:'결제 절차 시작', payment_cancel:'결제 취소', payment_pending:'결제 확인 중',
  payment_error:'결제 오류', paid_open:'유료 내용 열람', birth_error:'생년월일 입력 확인 필요',
  wish_view:'소원 선택 화면', top_error:'명당 추천 오류', spot_entry:'링크로 명당 상세 열림',
};
export const actions = {...clicks,...stages};
export type Action=keyof typeof actions;
export const isAction=(a:unknown):a is Action => typeof a==='string' && Object.prototype.hasOwnProperty.call(actions,a);
export const isClick=(a:Action) => Object.prototype.hasOwnProperty.call(clicks,a);
