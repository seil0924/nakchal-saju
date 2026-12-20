import {describe,it,expect} from 'vitest';
import {computeReport} from '../report';
import {reportPdf} from '../report-pdf';

describe('구매한 책의 PDF 목차',()=>{
  // 링크는 문서 안에서만 이동한다. 기기나 계정이 달라도 원문과 목차를 오갈 수 있어야 한다.
  it.each(['daepyo','strategy','decade','newyear'] as const)('%s의 목차와 본문을 양방향으로 연결한다',async cat=>{
    const result=computeReport({
      birth:'1974-05-16',gender:'M',time:'09:20',name:'시연',cat,
      ...(cat==='daepyo' ? {concern:'contracts',focusId:'card-contract'} : {}),
      ...(cat==='strategy' ? {partner:'1975-01-01'} : {}),
    },2);
    const data=await reportPdf({...result,cat,level:2});
    const pdf=data.toString('latin1');
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf).not.toMatch(/\/S \/(?:URI|Launch|JavaScript)\b/);
    const pages=pdf.match(/\/Type \/Page\b/g)?.length??0;
    const buttons=[...pdf.matchAll(/\/D \((part-\d+|contents)\)/g)].map(m=>m[1]);
    const destinations=[...pdf.matchAll(/\((part-\d+|contents)\) \[\d+ 0 R \/XYZ/g)].map(m=>m[1]);
    expect(buttons.filter(k=>k==='contents')).toHaveLength(pages-1);
    expect(destinations).toHaveLength(new Set(destinations).size);
    expect(new Set(buttons)).toEqual(new Set(destinations));
    expect(destinations.length).toBeGreaterThanOrEqual(cat==='newyear'?8:cat==='decade'?13:19);
  },60000);
});
