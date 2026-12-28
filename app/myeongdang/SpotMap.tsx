'use client';
import {recordAction} from '@/lib/visit-client';
import {useEffect,useRef,useState} from 'react';
import * as L from 'leaflet';
import {elements,type Listed} from '@/lib/lucky-visit';
import 'leaflet/dist/leaflet.css';

type Props={items:Listed[]; selected:string; choose:(name:string)=>void; tag:string};
export default function SpotMap({items,selected,choose,tag}:Props) {
  const div=useRef<HTMLDivElement>(null);
  const map=useRef<L.Map>();
  const [failed,setFailed]=useState(false);
  const [reset,setReset]=useState(0);
  useEffect(()=>{
    const el=div.current!;
    const m=L.map(el,{scrollWheelZoom:false,minZoom:5,maxZoom:18,attributionControl:false,zoomControl:false});
    L.control.zoom({zoomInTitle:'확대',zoomOutTitle:'축소'}).addTo(m);
    L.control.attribution({prefix:false}).addTo(m);
    let loaded=false;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom:19,
    }).on('tileload',()=>{loaded=true;setFailed(false);}).on('tileerror',()=>{if(!loaded)setFailed(true);}).addTo(m);
    map.current=m;
    const observer=new ResizeObserver(()=>m.invalidateSize());
    observer.observe(el);
    return ()=>{observer.disconnect();m.remove();map.current=undefined;};
  },[]);
  useEffect(()=>{
    const m=map.current!;
    const visible=items[0].km!==null?items.slice(0,6):items;
    m.fitBounds(visible.map(p=>[p.lat,p.lng] as L.LatLngTuple),{padding:[36,40],maxZoom:14,animate:false});
  },[items,reset]);
  useEffect(()=>{
    const m=map.current!;
    const layer=L.layerGroup().addTo(m);
    const active=items.find(p=>p.name===selected)??items[0];
    const ordered=[active,...items.filter(p=>p!==active)];
    if(selected){
      // 목록에서 고른 곳은 주변 표시와 겹치지 않는 배율까지 확대한다.
      let zoom=m.getZoom();
      while(zoom<m.getMaxZoom() && items.some(p=>p!==active && m.project(active,zoom).distanceTo(m.project(p,zoom))<40))zoom++;
      if(zoom>m.getZoom())m.setView(active,zoom,{animate:false});
      else m.panInside(active,{padding:[45,45],animate:false});
    }
    function draw(){
      layer.clearLayers();
      const groups:{point:L.Point;members:Listed[]}[]=[];
      for(const p of ordered){
        const point=m.project(p);
        const near=groups.find(g=>point.distanceTo(g.point)<40);
        if(near && m.getZoom()<m.getMaxZoom())near.members.push(p);
        else groups.push({point,members:[p]});
      }
      for(const {members} of groups){
        const p=members[0],group=members.length>1;
        const el=elements.find(e=>e.name===(tag||p.tags[0]))!;
        const title=group?members.length+'곳 확대':p.name;
        const icon=L.divIcon({iconSize:[30,30],iconAnchor:[15,15],
          className:'md-marker'+(group?' md-group':'')+(p===active?' md-active':''),
          html:group?'<span>'+members.length+'</span>':'<span style="background:'+el.color+'">'+el.name+'</span>'});
        L.marker([p.lat,p.lng],{title,alt:title,icon,keyboard:false,zIndexOffset:p===active?900:0})
          .bindTooltip(title,{direction:'top',offset:[0,-14]}).on('click',()=>{
            recordAction('marker');
            if(!group){choose(p.name);return;}
            const bounds=L.latLngBounds(members.map(q=>[q.lat,q.lng] as L.LatLngTuple));
            const zoom=Math.max(m.getZoom()+1,m.getBoundsZoom(bounds,false,L.point(90,90)));
            m.setView(bounds.getCenter(),Math.min(zoom,m.getMaxZoom()),{animate:false});
          }).addTo(layer);
      }
    }
    draw();
    m.on('zoomend',draw);
    return ()=>{m.off('zoomend',draw);layer.remove();};
  },[items,tag,choose,selected]);
  return <div className="md-geo">
    <div className="md-leaf" ref={div} role="region" aria-label="개운 명당 지도. 아래 목록으로도 선택할 수 있어요."/>
    <button type="button" className="md-fit" onClick={()=>setReset(x=>x+1)}>{items[0].km!==null?'가까운 곳':'한눈에 보기'}</button>
    {failed && <p role="status">지도를 불러올 수 없어요. 아래 목록의 카카오맵으로 위치를 확인하세요.</p>}
  </div>;
}
