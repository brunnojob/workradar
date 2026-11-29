import { telefoneWhats } from "@/lib/rf";
import type { LeadRow } from "@/lib/queries";

export function Metricas({ leads, abordagens }: { leads: LeadRow[]; abordagens: number }) {
  const cid = (re: RegExp) => leads.filter((l) => re.test(`${l.cidade ?? ""} ${l.bairro ?? ""}`)).length;
  const icarai = leads.filter((l) => /icara/i.test(l.bairro ?? "") || /icara/i.test(l.endereco ?? "")).length;
  const whats = leads.filter((l) => telefoneWhats(l.telefone_publico)).length;
  const fechados = leads.filter((l) => l.status_funil === "CONTRATO_FECHADO").length;
  const conv = leads.length ? ((fechados / leads.length) * 100).toFixed(1) : "0.0";
  const items = [
    ["Mapeadas", leads.length], ["São Gonçalo", cid(/s[aã]o gon/i)], ["Niterói", cid(/niter/i)], ["Icaraí", icarai], ["Maricá", cid(/maric/i)],
    ["Com WhatsApp", whats], ["Abordagens", abordagens], ["Conversão", `${conv}%`],
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-px overflow-hidden rounded border border-border bg-border lg:grid-cols-8">
      {items.map(([k, v]) => (
        <div key={k} className="bg-card px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</p>
          <p className="font-mono text-xl font-semibold text-primary">{v}</p>
        </div>
      ))}
    </div>
  );
}
