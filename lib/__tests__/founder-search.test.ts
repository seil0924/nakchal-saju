import { it,expect } from 'vitest';
import { searchFounders } from '../founder-search';
import { TYCOONS, tycoonSlug } from '../tycoon';

const directory = Object.fromEntries(TYCOONS.map(t => [tycoonSlug(t.name),
  { name:t.name, en:t.en, company:t.co.split(' · ')[0] }]));
it('이름, 영문 표기와 회사로 비교 인물을 찾는다', () => {
  expect(searchFounders(directory,'')).toHaveLength(TYCOONS.length);
  for(const q of ['애플','apple',' 스티브잡스','Steve Jobs']){
    expect(searchFounders(directory,q).map(x=>x[1].name)).toContain('스티브 잡스');
  }
  expect(searchFounders(directory,'현대').map(x=>x[1].name)).toContain('정주영');
  expect(searchFounders(directory,'__no_such_founder__')).toEqual([]);
});
