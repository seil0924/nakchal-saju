export type FounderLabel = { name: string; en: string; company: string };
export type FounderDirectory = Record<string, FounderLabel>;

const fold = (v:string) => v.normalize('NFKC').replace(/[\s·.-]/g,'').toLowerCase();
const aliases: Record<string,string> = {
  apple:'애플', microsoft:'마이크로소프트', chanel:'샤넬', disney:'디즈니',
  amazon:'아마존', google:'구글', starbucks:'스타벅스', toyota:'도요타 토요타', tesla:'테슬라',
};

export function searchFounders(directory:FounderDirectory, query:string) {
  const q = fold(query);
  if (!q) return Object.entries(directory);
  return Object.entries(directory).filter(([, item]) =>
    [item.name,item.en,item.company,aliases[fold(item.company)] || ''].some(s => fold(s).includes(q)));
}
