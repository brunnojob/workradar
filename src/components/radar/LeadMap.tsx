import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup } from "react-leaflet";
import { RF, distanciaKm, telefoneWhats } from "@/lib/rf";
import type { LeadRow } from "@/lib/queries";

export default function LeadMap({ leads, center, raioKm, onAbordagem }: { leads: LeadRow[]; center: { lat: number; lng: number }; raioKm: number; onAbordagem: (l: LeadRow) => void }) {
  const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const amber = css("--primary"); const teal = css("--chart-2"); const green = css("--success");
  return (
    <MapContainer key={`${center.lat},${center.lng}`} center={[center.lat, center.lng]} zoom={raioKm > 10 ? 10 : raioKm > 4 ? 12 : 13} className="h-full w-full" scrollWheelZoom>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" className="map-dark" attribution="&copy; OpenStreetMap" />
      <Circle center={[center.lat, center.lng]} radius={raioKm * 1000} pathOptions={{ color: teal, weight: 1, fillOpacity: 0.05, dashArray: "4 6" }} />
      <CircleMarker center={[RF.base.lat, RF.base.lng]} radius={10} pathOptions={{ color: amber, fillColor: amber, fillOpacity: 0.9, weight: 3 }}>
        <Popup><b>{RF.nome}</b><br />{RF.endereco}</Popup>
      </CircleMarker>
      {leads.filter((l) => l.latitude != null && l.longitude != null).map((l) => {
        const w = telefoneWhats(l.telefone_publico);
        return (
          <CircleMarker key={l.id} center={[l.latitude!, l.longitude!]} radius={6} pathOptions={{ color: w ? green : teal, fillOpacity: 0.7, weight: 1 }}>
            <Popup>
              <div className="space-y-1 text-xs">
                <p className="text-sm font-semibold">{l.nome_fantasia || l.razao_social}</p>
                <p>{l.endereco ?? l.bairro ?? l.cidade}</p>
                <p className="font-mono">{distanciaKm(RF.base, { lat: l.latitude!, lng: l.longitude! }).toFixed(1)} km da sede</p>
                {l.telefone_publico && <p>📞 {l.telefone_publico}</p>}
                <button className="mt-1 rounded bg-primary px-2 py-1 font-semibold text-primary-foreground" onClick={() => onAbordagem(l)}>Gerar Abordagem</button>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
