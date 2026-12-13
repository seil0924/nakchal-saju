import type { TyPick } from '@/lib/tycoon';
import { founderLens } from '@/lib/founder-lens';

// 카드에는 생일, 사용자 이름, 일주, 접근용 링크를 쓰지 않는다.
export async function trioCard(items:TyPick[], pool:string) {
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d');
  if (!ctx) return null;
  const tiger=new Image();tiger.src='/tiger/smile.webp';
  await Promise.allSettled([document.fonts.load('72px Jua'),tiger.decode()]);
  const ink='#182333', blue='#103f72', red='#a52b0d';
  const label=(text:string,x:number,y:number,size:number,color:string,max=900)=>{
    ctx.fillStyle=color;ctx.font=size+'px Jua, sans-serif';ctx.fillText(text,x,y,max);
  };
  ctx.fillStyle='#f1f6fb';ctx.fillRect(0,0,1080,1350);
  if(tiger.naturalWidth)ctx.drawImage(tiger,723,72,286,286*tiger.naturalHeight/tiger.naturalWidth);
  label('낙찰사주  /  사업가 테스트',70,100,38,blue);
  label(founderLens(items[0]).roleShort,70,219,92,red,630);
  label('내 사주와 닮은 '+(pool==='전체'?'':pool+' ')+'사업가 세 명',70,328,53,ink);
  items.forEach((item,i)=>{
    const y=390+i*241,view=founderLens(item);
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.roundRect(65,y,950,218,30);ctx.fill();
    label(item.name,106,y+78,61,blue,615);
    label('공통 '+item.count+' / 6',775,y+75,44,red,195);
    label(item.tycoon.co.split(' · ')[0]+'  ·  '+view.peerShort,106,y+137,39,ink,847);
    label(view.common.join('  ·  ') || '공통 항목 없음',106,y+187,31,blue,850);
  });
  label('내 친구는 누구와 닮았을까?',70,1190,56,ink);
  label('nakchalsaju.com/ceo',70,1263,46,blue);
  label('공개 출생일의 삼주 기준  ·  재미로 보는 비교',70,1311,28,ink);
  return new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
}
