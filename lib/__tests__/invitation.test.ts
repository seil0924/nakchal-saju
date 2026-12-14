import {it,expect,vi,afterEach} from 'vitest';
import {invitation,sendInvite} from '../invitation';
import {resolveInvite} from '../invite-server';
import {TYCOONS,tycoonSlug,shortlist} from '../tycoon';
import {chartFromBirth} from '../engine';
import {computeReport} from '../report';

afterEach(()=>vi.unstubAllGlobals());
it('모든 사업가와 0~6개 일치 초대가 같은 대상으로 열림',()=>{
  for(const person of TYCOONS){
    for(let count=0;count<=6;count++){
      const original={name:person.name,slug:tycoonSlug(person.name),count};
      const {path}=invitation(original);
      expect(path).toMatch(/^\/ceo\/invite\/[^/]+\/[0-6]$/);
      expect(resolveInvite(path.split("/")[3],String(count))).toEqual(original);
      const [, , , slug,n]=path.split('/');
      expect(resolveInvite(decodeURIComponent(slug),n)).toEqual(original);
    }
  }
  expect(resolveInvite('unknown','2')).toBeNull();
  expect(resolveInvite('%aa','2')).toBeNull();
  for(const value of ['-1','7','1.5','','01','0?x'])expect(resolveInvite(tycoonSlug(TYCOONS[0].name),value)).toBeNull();
});
it('대표 사주의 구매 전후 공유는 같은 공개 비교 링크이며 원문 주소와 토큰은 전달하지 않음',()=>{
  const input={cat:'daepyo',birth:'1993-09-24',name:'검사용이름'};
  const free=computeReport(input,0),paid=computeReport(input,2);
  const top=shortlist(chartFromBirth(input.birth,null)).all[0];
  expect(free.invite).toEqual({name:top.name,slug:top.slug,count:top.count});
  expect(paid.invite).toEqual(free.invite);
  const result=invitation({...top, ...{token:'secret',reportId:'test-id',birth:input.birth}});
  expect(JSON.stringify(result)).not.toMatch(/검사용이름|report|secret|1993|test-id/);
  expect(invitation(paid.invite,true).path).toBe('/ceo');
  expect(invitation(computeReport({...input,cat:'sajeong'},1).invite).path).toBe('/product/taekil');
});
it('공유 취소 시 복사하지 않으며 지원하지 않으면 문구, 링크, 수동 복사 순으로 지원',async()=>{
  const share=vi.fn().mockRejectedValueOnce(new DOMException('cancel','AbortError')).mockRejectedValue(new Error());
  const writeText=vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator',{share,clipboard:{writeText}});
  const payload={text:'초대 문구',url:'https://nakchalsaju.com/ceo'};
  expect(await sendInvite(payload)).toBe('cancelled');
  expect(writeText).not.toHaveBeenCalled();
  expect(await sendInvite(payload)).toBe('message');
  expect(writeText).toHaveBeenCalledWith(payload.text+'\n'+payload.url);
  expect(await sendInvite(payload,true)).toBe('link');
  expect(writeText).toHaveBeenLastCalledWith(payload.url);
  writeText.mockRejectedValue(new Error());
  expect(await sendInvite(payload,true)).toBe('manual');
});
