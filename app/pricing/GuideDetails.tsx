'use client';

import { useEffect } from 'react';

export default function GuideDetails() {
  useEffect(()=>{
    const reveal=()=>{
      const target=document.getElementById(location.hash.slice(1));
      if (target instanceof HTMLDetailsElement && target.matches('.pricing-page details')) {
        target.open=true;
        target.scrollIntoView({block:'start'});
      }
    };
    reveal();
    window.addEventListener('hashchange',reveal);
    return ()=>window.removeEventListener('hashchange',reveal);
  },[]);
  return null;
}
