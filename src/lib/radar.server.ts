import { scoreAderencia, limparCnpj, type Frente } from "./rf";

export type RawLead = {
  cnpj?: string | null; fonte_ref: string; nome_fantasia: string; segmento: string; endereco: string | null;
  bairro: string | null; cidade: string | null; latitude: number | null; longitude: number | null;
  telefone_publico: string | null; email_publico: string | null; site: string | null; fonte_dados: string;
};

const NICHO_TAGS: [RegExp, string[]][] = [
  [/supermerc|mercado/, ['["shop"~"supermarket|convenience|greengrocer|butcher"]']],
  [/cl[ií]nic|m[ée]dic|odonto|dent/, ['["amenity"~"clinic|doctors|dentist|hospital"]', '["healthcare"]']],
  [/condom|edif|pr[ée]dio/, ['["building"~"apartments|commercial|residential"]["name"]']],
  [/restaur|bar|lanch/, ['["amenity"~"restaurant|fast_food|cafe|bar"]']],
  [/academ/, ['["leisure"="fitness_centre"]', '["amenity"="gym"]']],
  [/oficina/, ['["shop"~"car_repair|tyres"]', '["craft"]']],
  [/estaleiro|naval|offshore|mar[ií]tim/, ['["industrial"~"shipyard|port"]', '["landuse"~"industrial|port"]["name"]', '["man_made"="pier"]["name"]']],
  [/galp|ind[uú]str/, ['["building"~"warehouse|industrial"]', '["landuse"="industrial"]["name"]', '["industrial"]']],
];
const GENERIC = ['["shop"]', '["amenity"~"clinic|doctors|dentist|restaurant|hospital|pharmacy"]', '["office"]', '["craft"]', '["industrial"]', '["building"~"commercial|warehouse"]["name"]'];

function tagsFor(nicho: string, frente: Frente): string[] {
  const n = nicho.toLowerCase().trim();
  for (const [re, tags] of NICHO_TAGS) if (re.test(n)) return tags;
  if (!n && frente === "OFFSHORE") return NICHO_TAGS[6]?.[1] ?? GENERIC;
  if (!n && frente === "ELETRICA") return NICHO_TAGS[7]?.[1] ?? GENERIC;
  return GENERIC;
}

function segFromTags(t: Record<string, string>, nicho: string): string {
  return nicho || t["shop"] || t["amenity"] || t["healthcare"] || t["leisure"] || t["industrial"] || t["office"] || t["craft"] || t["building"] || t["landuse"] || "comércio";
}

export async function overpass(lat: number, lng: number, raioKm: number, nicho: string, frente: Frente): Promise<RawLead[]> {
  const r = Math.round(raioKm * 1000);
  const parts = tagsFor(nicho, frente).map((t) => `nwr${t}["name"](around:${r},${lat},${lng});`).join("");
  const q = `[out:json][timeout:25];(${parts});out center tags 200;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "WorkRadar/1.0 (atendimento@rf-offshore.com)" },
    body: "data=" + encodeURIComponent(q),
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  const json = (await res.json()) as { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] };
  return json.elements.filter((e) => e.tags?.["name"]).map((e) => {
    const t = e.tags ?? {};
    const la = e.lat ?? e.center?.lat ?? null; const lo = e.lon ?? e.center?.lon ?? null;
    const rua = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(", ");
    return {
      fonte_ref: `osm:${e.type}/${e.id}`, nome_fantasia: t["name"] ?? "", cnpj: limparCnpj(t["ref:cnpj"] ?? t["cnpj"] ?? ""), segmento: segFromTags(t, nicho),
      endereco: rua || null, bairro: t["addr:suburb"] ?? null, cidade: t["addr:city"] ?? null,
      latitude: la, longitude: lo, telefone_publico: t["phone"] ?? t["contact:phone"] ?? t["contact:whatsapp"] ?? null,
      email_publico: t["email"] ?? t["contact:email"] ?? null, site: t["website"] ?? t["contact:website"] ?? null,
      fonte_dados: "OpenStreetMap",
    };
  });
}

export async function googlePlaces(lat: number, lng: number, raioKm: number, texto: string, nicho: string): Promise<RawLead[]> {
  const key = process.env["GOOGLE_MAPS_API_KEY"];
  const lovableKey = process.env["LOVABLE_API_KEY"];
  if (!key || !lovableKey) throw new Error("Conecte o Google Maps nas conexões do projeto.");
  const res = await fetch("https://connector-gateway.lovable.dev/google_maps/places/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.nationalPhoneNumber,places.websiteUri,places.primaryType" },
    body: JSON.stringify({ textQuery: texto, languageCode: "pt-BR", pageSize: 20, locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: Math.min(50000, raioKm * 1000) } } }),
  });
  if (res.status === 403) {
    const body = await res.text();
    console.error(`Google Places 403: ${body}`);
    if (body.includes("API_KEY_HTTP_REFERRER_BLOCKED")) throw new Error('A chave de servidor do Google precisa de restrição por IP ou "None", não por site.');
    if (body.includes("API_KEY_SERVICE_BLOCKED")) throw new Error("Permita a Places API (New) na chave de servidor do Google.");
    throw new Error("O Google negou a consulta (403). Confira as permissões da conexão.");
  }
  if (!res.ok) {
    const body = await res.text(); console.error(`Google Places ${res.status}: ${body}`);
    throw new Error(`Google Places indisponível (${res.status}). Tente mais tarde.`);
  }
  const json = (await res.json()) as { places?: { id: string; displayName?: { text: string }; formattedAddress?: string; location?: { latitude: number; longitude: number }; nationalPhoneNumber?: string; websiteUri?: string; primaryType?: string }[] };
  return (json.places ?? []).map((p) => ({
    fonte_ref: `gplaces:${p.id}`, nome_fantasia: p.displayName?.text ?? "Sem nome", segmento: nicho || p.primaryType || "comércio",
    endereco: p.formattedAddress ?? null, bairro: null, cidade: null,
    latitude: p.location?.latitude ?? null, longitude: p.location?.longitude ?? null,
    telefone_publico: p.nationalPhoneNumber ?? null, email_publico: null, site: p.websiteUri ?? null, fonte_dados: "Google Places",
  }));
}

export function withScore(l: RawLead, frente: Frente, cidadeZona: string) {
  return { ...l, cidade: l.cidade ?? cidadeZona, frente_negocio: frente, score_aderencia: scoreAderencia({ telefone: l.telefone_publico, lat: l.latitude, lng: l.longitude, segmento: l.segmento }) };
}

export type ReceitaCnpj = { razao_social?: string; nome_fantasia?: string; cnae_fiscal?: number; cnae_fiscal_descricao?: string; cnaes_secundarios?: { codigo: number; descricao: string }[]; descricao_situacao_cadastral?: string; qsa?: { nome_socio: string; qualificacao_socio: string }[]; logradouro?: string; numero?: string; bairro?: string; municipio?: string; uf?: string; cep?: string; ddd_telefone_1?: string; email?: string | null };
export async function brasilApi(cnpj: string): Promise<ReceitaCnpj> {
  const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { headers: { "User-Agent": "WorkRadar/1.0" } });
  if (res.status === 404) throw new Error("CNPJ não encontrado na Receita");
  if (!res.ok) throw new Error(`BrasilAPI ${res.status}`);
  return (await res.json()) as ReceitaCnpj;
}
export function receitaToLead(r: ReceitaCnpj) {
  const cap = (s?: string) => (s ? s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : null);
  return {
    razao_social: r.razao_social ?? null,
    cnae_principal: r.cnae_fiscal ? `${r.cnae_fiscal} - ${r.cnae_fiscal_descricao ?? ""}` : null,
    endereco: [r.logradouro, r.numero].filter(Boolean).join(", ") || null,
    bairro: cap(r.bairro), cidade: cap(r.municipio), uf: r.uf ?? "RJ",
    dados_receita: { situacao: r.descricao_situacao_cadastral ?? null, socios: r.qsa?.map((s) => `${s.nome_socio} (${s.qualificacao_socio})`) ?? [], cnaes_secundarios: r.cnaes_secundarios?.slice(0, 8).map((c) => `${c.codigo} - ${c.descricao}`) ?? [], cep: r.cep ?? null },
  };
}

export async function geocode(q: string): Promise<{ lat: number; lng: number } | null> {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`, { headers: { "User-Agent": "WorkRadar/1.0 (atendimento@rf-offshore.com)" } });
  if (!res.ok) return null;
  const j = (await res.json()) as { lat: string; lon: string }[];
  return j[0] ? { lat: Number(j[0].lat), lng: Number(j[0].lon) } : null;
}
