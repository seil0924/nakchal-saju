import { ADSENSE_CLIENT, adsOn } from './ads';

// 인증 후 돌아온 주소에는 비회원 열람 키가 붙기도 한다. URL을 자동으로
// 수집하는 스크립트는 키를 지운 뒤에만 시작한다. 저장을 거부하면 시작하지 않는다.
// 게시자 번호는 adsOn에서 숫자 형식으로 한정하며, 방문자 입력은 삽입하지 않는다.
export const siteTags = `(function(){
  function load(src,crossOrigin){
    var tag=document.createElement('script');
    tag.async=true;
    if(crossOrigin)tag.crossOrigin='anonymous';
    tag.src=src;
    document.head.appendChild(tag);
  }
  function start(){
    // 앱의 방문 통계가 제외하는 점검 트래픽을 자동 페이지 조회에도 섞지 않는다.
    var query=new URLSearchParams(location.search);
    if(/^\\/admin(?:\\/|$)/.test(location.pathname)||query.get('qa')==='1'||query.get('test')==='1'||/^(qa|test|internal)$/i.test((query.get('utm_source')||'').trim()))return;
    try{if(sessionStorage.getItem('nv:qa')||localStorage.getItem('nv:skip')||localStorage.getItem('nv:visit-off'))return;}catch(e){}
    if(location.pathname.startsWith('/report/')&&new URLSearchParams(location.search).has('t'))return;
    window.removeEventListener('nk:report-url-clean',start);
    window.dataLayer=window.dataLayer||[];
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    load('https://www.googletagmanager.com/gtm.js?id=GTM-WZR46LPT');
    ${adsOn() ? "load('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+ADSENSE_CLIENT+"',true);" : ''}
    load('/_vercel/insights/script.js');
  }
  window.addEventListener('nk:report-url-clean',start);
  start();
})();`;
