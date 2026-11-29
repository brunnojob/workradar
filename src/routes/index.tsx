import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lazy, Suspense, useMemo, useState } from "react";
import { toast } from "sonner";
import { Radar, Upload, Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { leadsQuery, type LeadRow } from "@/lib/queries";
import { runScan, importCnpjs } from "@/lib/radar.functions";
import { ZONAS, FRENTES, RF, ETAPAS, distanciaKm, telefoneWhats, celularesUnicos, type Frente } from "@/lib/rf";
import { Metricas } from "@/components/radar/Metricas";
import { StudioDialog } from "@/components/radar/StudioDialog";
import { CnpjButton, OptOutButton } from "@/components/radar/LeadActions";
import { DailyDisclosure } from "@/components/radar/DailyDisclosure";
import { MapsSync } from "@/components/radar/MapsSync";
import { semSite } from "@/lib/rf";

const LeadMap = lazy(() => import("@/components/radar/LeadMap"));

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Radar de Leads — WorkRadar" },
    { name: "description", content: "Radar geolocalizado de empresas no Leste Fluminense para a RF Soluções Offshore | Elétricas." },
    { property: "og:title", content: "Radar de Leads — WorkRadar" },
    { property: "og:description", content: "Radar geolocalizado de empresas no Leste Fluminense." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: RadarPage,
});

function RadarPage() {
  const { data } = useSuspenseQuery(leadsQuery);
  const qc = useQueryClient();
  const scan = useServerFn(runScan);
  const [zona, setZona] = useState("sg");
  const [frente, setFrente] = useState<Frente>("COMERCIO");
  const [nicho, setNicho] = useState("supermercado");
  const [raio, setRaio] = useState(5);
  const [busy, setBusy] = useState(false);
  const [studio, setStudio] = useState<LeadRow | null>(null);
  const [ofertaSite, setOfertaSite] = useState(false);
  const [somenteSemSite, setSomenteSemSite] = useState(false);
  const [filtro, setFiltro] = useState("");
  const z = ZONAS.find((x) => x.id === zona);
  const f = FRENTES.find((x) => x.id === frente);

  const visiveis = useMemo(() => data.leads.filter((l) => (!somenteSemSite || semSite(l.site)) && (!filtro || `${l.nome_fantasia} ${l.razao_social} ${l.segmento} ${l.bairro} ${l.cidade}`.toLowerCase().includes(filtro.toLowerCase()))), [data.leads, filtro, somenteSemSite]);
  const semSiteVisiveis = visiveis.filter((l) => semSite(l.site));
  const abrirStudio = (lead: LeadRow, site = false) => { setOfertaSite(site); setStudio(lead); };

  const varrer = async () => {
    setBusy(true);
    try {
      const r = await scan({ data: { zona, frente, nicho, raioKm: raio } });
      if (!r.ok) toast.error(r.erro);
      else toast.success(`${r.encontrados} empresas encontradas (${r.fonte}) · ${r.novos} novas salvas`);
      qc.invalidateQueries({ queryKey: ["leads"] });
    } catch { toast.error("A varredura falhou. Tente novamente."); } finally { setBusy(false); }
  };

  if (!z || !f) return null;
  return (
    <div className="mx-auto max-w-[1500px] space-y-3 px-4 py-4">
      <section className="radar-grid grid gap-3 rounded border border-border bg-card p-3 md:grid-cols-[1fr_1fr_1fr_1.2fr_auto] md:items-end">
        <label className="space-y-1 text-xs text-muted-foreground">Região
          <Select value={zona} onValueChange={(v) => { const selected = ZONAS.find((x) => x.id === v); if (selected) { setZona(v); setRaio(selected.raioPadrao); } }}>
            <SelectTrigger aria-label="Região"><SelectValue /></SelectTrigger>
            <SelectContent className="z-[1100]">{ZONAS.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="space-y-1 text-xs text-muted-foreground">Frente
          <Select value={frente} onValueChange={(v) => { const nf = FRENTES.find((x) => x.id === v); if (nf) { setFrente(nf.id); setNicho(nf.nichos[0] ?? ""); } }}>
            <SelectTrigger aria-label="Frente"><SelectValue /></SelectTrigger>
            <SelectContent className="z-[1100]">{FRENTES.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="space-y-1 text-xs text-muted-foreground">Nicho
          <Input value={nicho} onChange={(e) => setNicho(e.target.value)} list="nichos" aria-label="Nicho" />
          <datalist id="nichos">{[...new Set(f.nichos.concat(["clínica", "condomínio", "restaurante", "academia", "oficina", "estaleiro", "galpão"]))].map((n) => <option key={n} value={n} />)}</datalist>
        </label>
        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex justify-between"><span>Raio</span><span className="font-mono text-primary">{raio} km</span></div>
          <Slider min={1} max={25} step={1} value={[raio]} onValueChange={(v) => setRaio(v[0] ?? 5)} aria-label="Raio em km" />
        </div>
        <Button onClick={varrer} disabled={busy} className="h-10 font-semibold">{busy ? <Loader2 className="size-4 animate-spin" /> : <Radar className="size-4" />} {busy ? "Varrendo…" : "Varrer região"}</Button>
        <p className="text-[11px] text-muted-foreground md:col-span-5">
          {z.bairros} · Varredura gratuita: OpenStreetMap · Google Places: sincronização com acesso confirmado.
        </p>
      </section>
      <MapsSync zona={zona} frente={frente} nicho={nicho} raioKm={raio} configured={data.googleAtivo} />

      <Metricas leads={data.leads} abordagens={data.abordagens} />

      <div className="grid gap-3 lg:grid-cols-[1.25fr_1fr]">
        <div className="h-[460px] overflow-hidden rounded border border-border">
          <ClientOnly fallback={<div className="radar-grid h-full" />}>
            <Suspense fallback={<div className="radar-grid h-full" />}>
              <LeadMap leads={visiveis} center={{ lat: z.lat, lng: z.lng }} raioKm={raio} onAbordagem={(l) => abrirStudio(l)} />
            </Suspense>
          </ClientOnly>
        </div>
        <div className="space-y-3 rounded border border-border bg-card p-3 text-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Últimas varreduras</h2>
            <ImportDialog />
          </div>
          {data.historico.length === 0 ? <p className="text-muted-foreground">Nenhuma varredura ainda. Escolha a região e clique em "Varrer região".</p> : (
            <ul className="divide-y divide-border font-mono text-xs">
              {data.historico.map((h) => (
                <li key={h.id} className="flex justify-between gap-2 py-1.5">
                  <span className="truncate">{h.regiao_alvo} · {h.termo_busca} · {h.raio_km}km</span>
                  <span className="shrink-0 text-primary">+{h.total_captado} <span className="text-muted-foreground">{h.fonte_usada}</span></span>
                </li>
              ))}
            </ul>
          )}
          <div className="rounded border border-primary/30 bg-primary/5 p-2 text-xs">
            <p className="font-semibold text-primary">Sede · {RF.nome}</p>
            <p className="text-muted-foreground">{RF.endereco}</p>
          </div>
        </div>
      </div>

      <section className="rounded border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3">
          <h2 className="font-semibold">Leads reais <span className="font-mono text-muted-foreground">({visiveis.length})</span></h2>
          <div className="flex flex-wrap gap-2">
            <DailyDisclosure />
            <Button size="sm" variant={somenteSemSite ? "default" : "outline"} aria-pressed={somenteSemSite} onClick={() => setSomenteSemSite(!somenteSemSite)}>Sem site informado ({data.leads.filter((l) => semSite(l.site)).length})</Button>
            <Button size="sm" variant="outline" disabled={!semSiteVisiveis.length} onClick={() => {
              const text = semSiteVisiveis.map((l) => [l.nome_fantasia || l.razao_social, `CNPJ: ${l.cnpj || "não informado"}`, `Telefone: ${l.telefone_publico || "não informado"}`, `E-mail: ${l.email_publico || "não informado"}`, [l.endereco, l.bairro, l.cidade].filter(Boolean).join(" · "), `Fonte: ${l.fonte_dados}`, "Site não informado na fonte; confirmar com a empresa."].join("\n")).join("\n\n");
              const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
              const a = document.createElement("a"); a.href = url; a.download = "empresas-sem-site-workradar.txt"; a.click(); URL.revokeObjectURL(url);
            }}><Download className="size-4" /> Baixar sem site (.txt)</Button>
            <Button size="sm" variant="outline" onClick={() => {
              const nums = celularesUnicos(visiveis.map((l) => l.telefone_publico));
              if (!nums.length) { toast.error("Nenhum celular encontrado nos leads."); return; }
              const url = URL.createObjectURL(new Blob([nums.map((n) => "+" + n).join("\n")], { type: "text/plain" }));
              const a = document.createElement("a"); a.href = url; a.download = "celulares-workradar.txt"; a.click(); URL.revokeObjectURL(url);
              toast.success(`${nums.length} celulares baixados`);
            }}><Download className="size-4" /> Baixar celulares (.txt)</Button>
            <Input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar por nome, segmento, bairro…" className="max-w-xs" aria-label="Filtrar leads" />
          </div>
        </div>
        {visiveis.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">Nenhum lead ainda. Rode uma varredura ou importe CNPJs.</p> : (
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr><th className="p-2">Score</th><th className="p-2">Empresa</th><th className="p-2">Local</th><th className="p-2">Segmento</th><th className="p-2">Contato</th><th className="p-2">Etapa</th><th className="p-2 text-right">Ações</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visiveis.map((l) => {
                  const wa = telefoneWhats(l.telefone_publico);
                  const dist = l.latitude != null && l.longitude != null ? distanciaKm(RF.base, { lat: l.latitude, lng: l.longitude }) : null;
                  return (
                    <tr key={l.id} className="hover:bg-muted/40">
                      <td className="p-2 font-mono font-semibold text-primary">{l.score_aderencia ?? "–"}</td>
                      <td className="p-2"><p className="font-medium">{l.nome_fantasia || l.razao_social}</p>{l.razao_social && l.razao_social !== l.nome_fantasia && <p className="text-muted-foreground">{l.razao_social}</p>}<p className="text-[10px] text-muted-foreground">{l.fonte_dados}</p></td>
                      <td className="p-2">{[l.bairro, l.cidade].filter(Boolean).join(" / ")}{dist != null && <p className="font-mono text-muted-foreground">{dist.toFixed(1)} km</p>}</td>
                      <td className="p-2">{l.segmento}</td>
                      <td className="p-2">
                        {l.telefone_publico ? (wa ? <a className="text-success hover:underline" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">{l.telefone_publico}</a> : l.telefone_publico) : <span className="text-muted-foreground">sem telefone</span>}
                         {l.site ? <p><a className="text-secondary-foreground underline" href={l.site} target="_blank" rel="noreferrer">site</a></p> : <p className="text-xs text-primary">Site não informado</p>}
                      </td>
                      <td className="p-2">{ETAPAS.find((e) => e.id === l.status_funil)?.label}</td>
                      <td className="p-2"><div className="flex flex-wrap justify-end gap-1"><CnpjButton lead={l} /><Button size="sm" className="h-7 px-2 text-xs" onClick={() => abrirStudio(l)}>Gerar Abordagem</Button>{semSite(l.site) && <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => abrirStudio(l, true)}>Oferecer site · R$ 250</Button>}<OptOutButton lead={l} /></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <StudioDialog lead={studio} ofertaSite={ofertaSite} onClose={() => setStudio(null)} />
    </div>
  );
}

function ImportDialog() {
  const fn = useServerFn(importCnpjs); const qc = useQueryClient();
  const [t, setT] = useState(""); const [busy, setBusy] = useState(false); const [open, setOpen] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const r = await fn({ data: { texto: t } });
      toast.success(`${r.ok} de ${r.total} CNPJs importados`);
      r.falhas.slice(0, 3).forEach((f) => toast.error(f));
      qc.invalidateQueries({ queryKey: ["leads"] }); if (r.ok) { setOpen(false); setT(""); }
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="secondary"><Upload className="size-4" /> Importar CNPJs</Button></DialogTrigger>
      <DialogContent className="z-[1100]">
        <DialogHeader><DialogTitle>Importar CNPJs em lote</DialogTitle><DialogDescription>Cole um CSV, JSON ou lista com até 20 CNPJs. Os dados oficiais vêm da Receita Federal (BrasilAPI).</DialogDescription></DialogHeader>
        <Textarea rows={8} value={t} onChange={(e) => setT(e.target.value)} placeholder={"45.393.750/0001-09\n..."} aria-label="CNPJs" />
        <Button disabled={busy || !t.trim()} onClick={go}>{busy ? "Importando…" : "Importar"}</Button>
      </DialogContent>
    </Dialog>
  );
}
