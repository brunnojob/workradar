import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { leadsQuery, type LeadRow } from "@/lib/queries";
import { updateStatus } from "@/lib/radar.functions";
import { ETAPAS } from "@/lib/rf";
import { Metricas } from "@/components/radar/Metricas";
import { StudioDialog } from "@/components/radar/StudioDialog";
import { OptOutButton } from "@/components/radar/LeadActions";

export const Route = createFileRoute("/pipeline")({
  head: () => ({ meta: [
    { title: "Pipeline Comercial — WorkRadar" },
    { name: "description", content: "Funil comercial da RF Soluções: do novo lead ao contrato fechado." },
    { property: "og:title", content: "Pipeline Comercial — WorkRadar" },
    { property: "og:description", content: "Funil comercial da RF Soluções." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: Pipeline,
});

function Pipeline() {
  const { data } = useSuspenseQuery(leadsQuery);
  const [modo, setModo] = useState<"kanban" | "lista">("kanban");
  const [studio, setStudio] = useState<LeadRow | null>(null);
  return (
    <div className="mx-auto max-w-[1500px] space-y-3 px-4 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Pipeline comercial</h1>
        <div className="flex gap-1"><Button size="sm" variant={modo === "kanban" ? "default" : "outline"} onClick={() => setModo("kanban")}>Kanban</Button><Button size="sm" variant={modo === "lista" ? "default" : "outline"} onClick={() => setModo("lista")}>Lista</Button></div>
      </div>
      <Metricas leads={data.leads} abordagens={data.abordagens} />
      {modo === "kanban" ? (
        <div className="grid gap-3 overflow-x-auto md:grid-cols-5">
          {ETAPAS.map((e) => {
            const col = data.leads.filter((l) => l.status_funil === e.id);
            return (
              <div key={e.id} className="min-w-56 rounded border border-border bg-card">
                <p className="flex justify-between border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wider">{e.label}<span className="font-mono text-primary">{col.length}</span></p>
                <div className="max-h-[65vh] space-y-2 overflow-auto p-2">
                  {col.map((l) => (
                    <div key={l.id} className="space-y-1.5 rounded border border-border bg-background p-2 text-xs">
                      <div className="flex justify-between gap-2"><p className="font-medium">{l.nome_fantasia || l.razao_social}</p><span className="font-mono text-primary">{l.score_aderencia}</span></div>
                      <p className="text-muted-foreground">{[l.segmento, l.bairro || l.cidade].filter(Boolean).join(" · ")}</p>
                      <div className="flex gap-1"><StatusSelect lead={l} /><Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setStudio(l)}>Abordagem</Button><OptOutButton lead={l} /></div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-card text-sm">
          {data.leads.map((l) => (
            <div key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-2 sm:flex">
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{l.nome_fantasia || l.razao_social}</p><p className="truncate text-xs text-muted-foreground">{[l.segmento, l.bairro, l.cidade].filter(Boolean).join(" · ")}</p></div>
              <div className="flex shrink-0 gap-1"><StatusSelect lead={l} /><OptOutButton lead={l} /></div>
            </div>
          ))}
          {data.leads.length === 0 && <p className="p-6 text-center text-muted-foreground">Nenhum lead no funil ainda.</p>}
        </div>
      )}
      <StudioDialog lead={studio} onClose={() => setStudio(null)} />
    </div>
  );
}

function StatusSelect({ lead }: { lead: LeadRow }) {
  const fn = useServerFn(updateStatus); const qc = useQueryClient();
  return (
    <Select value={lead.status_funil} onValueChange={async (v) => { await fn({ data: { leadId: lead.id, status: v } }); toast.success("Etapa atualizada"); qc.invalidateQueries({ queryKey: ["leads"] }); }}>
      <SelectTrigger className="h-7 w-40 text-xs" aria-label="Etapa"><SelectValue /></SelectTrigger>
      <SelectContent>{ETAPAS.map((e) => <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}
