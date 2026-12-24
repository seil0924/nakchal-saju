'use client';
// 자리 사주의 옮길 자리 지도. 지금 자리를 가운데 두고 8방위 칸을 지도 위에 얹는다.
// 좌표는 화면에 그리는 데만 쓰고 저장하지 않는다. 지도 조각은 표시 영역만큼만 요청한다.
import { useEffect, useRef, useState } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DIR8, destination, sector, type MoveVerdict, type YearCaution } from '@/lib/taek-map';

type Pt = { lat: number; lng: number };
type Props = { from: Pt; to: Pt; verdict: MoveVerdict; caution: YearCaution };

const pin = (text: string, kind: string) => L.divIcon({
  className: 'jr-pin ' + kind, iconSize: [0, 0], html: '<span>' + text + '</span>',
});

export default function JariLeaflet({ from, to, verdict, caution }: Props) {
  const div = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>();
  const [failed, setFailed] = useState(false);
  const [reset, setReset] = useState(0);

  useEffect(() => {
    const el = div.current!;
    const m = L.map(el, { scrollWheelZoom: false, minZoom: 5, maxZoom: 18, zoomSnap: 0.25, attributionControl: false, zoomControl: false });
    L.control.zoom({ zoomInTitle: '확대', zoomOutTitle: '축소' }).addTo(m);
    L.control.attribution({ prefix: false }).addTo(m);
    let loaded = false;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · 주소 좌표 <a href="https://www.vworld.kr">브이월드</a>',
      maxZoom: 19,
    }).on('tileload', () => { loaded = true; setFailed(false); }).on('tileerror', () => { if (!loaded) setFailed(true); }).addTo(m);
    map.current = m;
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el);
    return () => { observer.disconnect(); m.remove(); map.current = undefined; };
  }, []);

  useEffect(() => {
    const m = map.current!;
    const layer = L.layerGroup().addTo(m);
    // 옮길 곳이 칸 안쪽에 들어오도록 거리보다 조금 넓게 잡는다. 같은 건물이어도 칸은 보여야 한다.
    const reach = Math.max(verdict.km * 1.5, 0.4);
    const edge: L.LatLngTuple[] = [];
    DIR8.forEach((name, i) => {
      const warn = i === caution.daejanggun || i === caution.samsal;
      const ring = sector(from, i, reach).map(p => [p.lat, p.lng] as L.LatLngTuple);
      L.polygon(ring, {
        className: 'jr-zone' + (warn ? ' warn' : '') + (i === verdict.dir ? ' goal' : ''),
        interactive: false,
      }).addTo(layer);
      // 방위 이름은 칸 바깥에 둔다. 안쪽에 두면 옮길 곳 표시와 겹친다.
      const at = destination(from, i * 45, reach * 1.2);
      const room = destination(from, i * 45, reach * 1.5);
      edge.push([room.lat, room.lng]);
      const tag = i === caution.daejanggun && i === caution.samsal ? '대장군방·삼살방'
        : i === caution.daejanggun ? '대장군방' : i === caution.samsal ? '삼살방' : '';
      L.marker([at.lat, at.lng], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'jr-dir' + (warn ? ' warn' : ''), iconSize: [0, 0], html: '<span>' + name + (tag ? '<small>' + tag + '</small>' : '') + '</span>' }),
      }).addTo(layer);
    });
    L.polyline([[from.lat, from.lng], [to.lat, to.lng]], { className: 'jr-path', interactive: false }).addTo(layer);
    L.marker([from.lat, from.lng], { icon: pin('지금', 'now'), keyboard: false, alt: '지금 사무실', zIndexOffset: 500 }).addTo(layer);
    L.marker([to.lat, to.lng], { icon: pin('옮길 곳', 'next'), keyboard: false, alt: '옮길 곳', zIndexOffset: 600 }).addTo(layer);
    m.fitBounds(L.latLngBounds(edge), { padding: [6, 6], animate: false });
    return () => { layer.remove(); };
  }, [from, to, verdict, caution, reset]);

  return (
    <div className="jr-geo">
      <div className="jr-map" ref={div} role="region"
        aria-label={`지금 사무실에서 옮길 곳까지 ${verdict.dirName}쪽 ${verdict.km}킬로미터를 표시한 지도`} />
      <button type="button" className="jr-fit" onClick={() => setReset(x => x + 1)}>전체 보기</button>
      {failed && <p role="status" className="jr-mapfail">지도를 불러오지 못했습니다. 위 나침반으로 방위를 확인해 주세요.</p>}
    </div>
  );
}
