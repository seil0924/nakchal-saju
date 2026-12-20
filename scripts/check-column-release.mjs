// Match the most recent scheduled slot to the public site before submitting URLs.
import fs from 'node:fs';
import matter from 'gray-matter';

const now = Date.now();
const base = 'https://nakchalsaju.com';
const dir = 'content/column';
const posts = fs.readdirSync(dir).filter(f=>f.endsWith('.md')).flatMap(file=>{
  const {data} = matter.read(dir+'/'+file);
  if(data.draft || !/^\d{4}-\d{2}-\d{2} (09|18):00$/.test(data.date))return [];
  const ms=Date.parse(data.date.replace(' ','T')+':00+09:00');
  const interval=data.date.endsWith('09:00')?9:15;
  if(ms>now || now-ms>=interval*3600000)return [];
  return [{ms,url:base+'/column/'+file.slice(0,-3)}];
}).sort((a,b)=>b.ms-a.ms);
async function read(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error(url+' HTTP '+response.status);
  return response.text();
}
if(posts.length){
  const [rss,sitemap]=await Promise.all([read(base+'/rss.xml'),read(base+'/sitemap.xml')]);
  for(const {url,ms} of posts){
    const item=rss.split('<item>').find(s=>s.includes('<link>'+url+'</link>'))?.split('</item>')[0];
    if(!item?.includes('<pubDate>'+new Date(ms).toUTCString()+'</pubDate>') ||
       !sitemap.includes('<loc>'+url+'</loc>') ||
       !(await read(url)).includes('rel="canonical" href="'+url+'"')){
      throw Error('공개 문서 불일치 '+url);
    }
  }
  console.log([base+'/column',...posts.map(p=>p.url)].join('\n'));
}
