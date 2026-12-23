import Link from 'next/link';
import type { AnchorHTMLAttributes } from 'react';

// 위치 권한 정책은 문서를 새로 열 때 적용된다. 홈에서 이어 온 문서에서는 위치가 차단된다.
export default function MenuLink(props:AnchorHTMLAttributes<HTMLAnchorElement> & {href:string}){
  if(props.href.split('?')[0]==='/myeongdang')return <a {...props}/>;
  return <Link {...props}/>;
}
