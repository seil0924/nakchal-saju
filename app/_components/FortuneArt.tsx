import type { OwnerConcern } from '@/lib/owner-concern';

// Small minhwa illustrations shared by the question tiles and the stitched report covers.
const gold='#ffcb59', dark='#172b4b', red='#da5039', paper='#fff4da', jade='#368884';
function Flower({x,y}:{x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`} stroke="#ad3729" fill={red} strokeWidth=".7">
    {[0,72,144,216,288].map(a=><ellipse key={a} cy="-3.5" rx="3.1" ry="3.7" transform={`rotate(${a})`}/>)}
    <circle r="2.4" fill={gold}/>
  </g>;
}
function Coin({x,y,r=9}:{x:number;y:number;r?:number}) {
  return <g transform={`translate(${x} ${y}) rotate(12) scale(${r/10})`}>
    <circle r="10" cy="1.5" fill="#d5892d"/><circle r="10" fill={gold}/>
    <circle r="8.2" stroke="#fff4ab" strokeWidth="1" fill="none"/>
    <path d="M-3-3H3V3H-3Z" fill="#ad6623" stroke="#925220" strokeWidth="1.4"/>
  </g>;
}
function Motif({name}:{name:OwnerConcern}) {
  switch(name){
    case 'contracts':return <>
      <g transform="rotate(-12 39 31)">
        <path d="M16 37Q23 28 20 11H59Q63 24 55 46H13Z" fill={paper}/>
        <path d="M17 9H57Q61 12 57 16H17Z" fill="#f6bc53"/><ellipse cx="17" cy="12.5" rx="3" ry="3.5" fill="#9a5035"/>
        <path d="M11 38H49Q54 39 52 43T57 46Q56 49 52 49H13Z" fill={gold}/>
        <ellipse cx="12" cy="43.5" rx="4" ry="5.5" fill="#e98b36"/><path d="M12 42Q15 44 12 45" fill="none"/>
        <path d="M28 22H48M27 27H39M26 32H37" fill="none" strokeWidth="1.5"/>
        <path d="M43 30H50V37H43Z" fill="none" stroke={red}/>
      </g>
      <g transform="rotate(36 57 25)"><path d="M54 6Q57 2 60 6L59 35H54Z" fill={jade}/><path d="M53 28H60V35H53Z" fill={gold}/><path d="M54 35Q50 41 55 47Q57 44 59 42Q61 39 59 35Z" fill={dark}/></g>
      <Flower x={20} y={16}/>
    </>;
    case 'income':return <>
      <path d="M31 18Q22 9 26 7L34 10Q38 2 42 9Q57 2 47 17Q70 33 59 47Q55 54 38 53Q14 54 16 39Q15 29 31 18Z" fill={red}/>
      <path d="M23 30Q11 51 42 50Q62 48 57 30Q62 43 55 48Q50 52 38 52Q10 53 23 30" fill="#ac302c" stroke="none"/>
      <path d="M30 16H48Q52 18 48 21H30Q26 18 30 16Z" fill={gold}/>
      <path d="M32 23Q28 24 26 30M46 23L51 30M38 10V14M31 11L34 15" fill="none" stroke="#9f3221"/>
      <Coin x={38} y={36} r={10}/><Coin x={62} y={40} r={9}/><Coin x={53} y={47} r={8}/>
      <path d="M28 18Q13 9 18 19Q22 24 30 18Q23 18 15 32L12 39" fill="none" stroke="#b77a23"/>
    </>;
    case 'continue':return <>
      <circle cx="53" cy="21" r="14" fill="#fa8053" stroke="none"/>
      <path d="M37 4V40M38 6L49 8L38 12Z" fill={red}/>
      <path d="M33 10Q25 26 13 35L33 33ZM41 15Q42 25 41 34L62 36Q52 30 41 15Z" fill={paper}/>
      <path d="M27 24L33 23M21 30L33 28M42 28L50 29M42 23L46 24" stroke="#e9a330" fill="none" strokeWidth="1.4"/>
      <path d="M11 38Q40 43 67 38L57 48H21Z" fill="#ca5b32"/>
      <path d="M6 49Q14 41 23 48T40 48T56 48T74 48M16 54Q20 51 24 54T41 54T58 54" stroke="#2769a1" strokeWidth="3" fill="none"/>
      <path d="M10 17Q14 14 18 18Q20 12 25 13" fill="none"/>
    </>;
    case 'trust':return <>
      <path d="M8 49Q36 52 69 39L74 32M63 41L67 33M56 44L66 48" fill="none" strokeWidth="3"/>
      {[false,true].map(left=><g key={String(left)} transform={left?'translate(79 -3) scale(-1 1)':''}>
        <path d="M25 34L6 21L17 35L7 34Q21 42 26 39M25 41L24 49M30 42L32 48" fill="#33719d"/>
        <path d="M39 23L33 22V18Z" fill={gold}/>
        <path d="M13 27Q22 30 22 21C23 11 37 13 35 23Q33 28 35 33C36 47 18 45 13 27Z" fill={dark}/>
        <path d="M19 32L32 25Q32 32 34 35Q33 44 23 40Z" fill={paper} stroke="none"/>
        <path d="M10 26Q19 29 25 26L28 31Q18 38 10 26Z" fill="#397baf"/>
        <circle cx="31" cy="20" r="1.5" fill="white" stroke="none"/>
      </g>)}
      <Flower x={39} y={9}/><Flower x={65} y={44}/>
    </>;
    case 'expand':return <>
      <path d="M14 49Q40 40 66 49Z" fill={jade}/><path d="M39 46L38 15M39 35Q20 34 18 21M40 28Q57 26 59 16" fill="none" strokeWidth="4"/>
      <Coin x={18} y={21}/><Coin x={39} y={14}/><Coin x={60} y={17}/><Flower x={56} y={36}/>
    </>;
    case 'relief':return <>
      <path d="M52 6C13 0 9 51 43 51Q65 50 68 29Q50 46 38 28Q32 15 52 6Z" fill={gold}/>
      <path d="M6 42H45Q55 38 46 35Q42 34 40 37Q37 25 24 31Q17 33 17 39Z" fill="#abdbdf"/>
      <Flower x={58} y={18}/>
    </>;
    case 'start':return <>
      <path d="M12 50L27 38L36 36L43 32L64 49Z" fill={gold}/>
      <path d="M37 38Q35 24 44 19M36 33L23 24" fill="none" strokeWidth="3"/>
      <path d="M41 24Q40 7 65 7Q62 26 41 24ZM32 30Q34 15 13 15Q15 31 32 30Z" fill={jade}/>
      <Flower x={37} y={14}/>
    </>;
  }
}
export default function FortuneArt({name}:{name:OwnerConcern}){
  return <svg className="fortune-art" viewBox="0 0 80 60" aria-hidden="true" width="80" height="60" stroke={dark} strokeWidth="1.95" strokeLinejoin="round" strokeLinecap="round">
    <path d="M10 9L11.5 13L15 14L11.5 15L10 19L8.5 15L5 14L8.5 13ZM69 12L70 15L73 16L70 17L69 20L68 17L65 16L68 15Z" fill="#dca039" stroke="none"/>
    <Motif name={name}/>
  </svg>;
}
