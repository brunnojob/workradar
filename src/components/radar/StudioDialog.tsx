import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, MessageCircle, Mail, Megaphone, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { generateCopies, updateStatus } from "@/lib/radar.functions";
import { RF, telefoneWhats } from "@/lib/rf";
import type { LeadRow } from "@/lib/queries";

type Copy = { canal: string; headline: string | null; mensagem_gerada: string | null; cta: string | null };

export function StudioDialog({ lead, onClose, ofertaSite = false }: { lead: LeadRow | null; onClose: () => void; ofertaSite?: boolean }) {
  const gen = useServerFn(generateCopies);
  const setStatus = useServerFn(updateStatus);
  const qc = useQueryClient();
  const [copies, setCopies] = useState<Copy[] | null>(null);
  useEffect(() => {
    if (!lead) return;
    setCopies(null);
    let active = true;
    gen({ data: { leadId: lead.id, ofertaSite } }).then((r) => { if (active) setCopies(r.copies); qc.invalidateQueries({ queryKey: ["leads"] }); }).catch(() => toast.error("Não foi possível gerar as peças."));
    return () => { active = false; };
  }, [lead?.id, ofertaSite]);
  const by = (c: string) => copies?.find((x) => x.canal === c);
  const wa = telefoneWhats(lead?.telefone_publico);
  const enviado = async () => {
    if (lead && ["NOVO_LEAD", "CNPJ_ENRIQUECIDO"].includes(lead.status_funil)) {
      await setStatus({ data: { leadId: lead.id, status: "ABORDAGEM_ENVIADA" } });
      qc.invalidateQueries({ queryKey: ["leads"] });
    }
  };
  const copiar = (t: string) => { navigator.clipboard.writeText(t); toast.success("Copiado"); };
  const Peca = ({ c }: { c: Copy | undefined }) => c ? (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-primary">{c.headline}</p>
      <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded border border-border bg-muted p-3 font-sans text-sm">{c.mensagem_gerada}</pre>
      <p className="text-xs text-muted-foreground">CTA: {c.cta}</p>
      <Button variant="outline" size="sm" onClick={() => copiar(`${c.headline}\n\n${c.mensagem_gerada}`)}><Copy className="size-4" /> Copiar</Button>
    </div>
  ) : null;
  return (
    <Dialog open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="z-[1100] max-w-2xl">
        <DialogHeader>
          <DialogTitle>{ofertaSite ? "Oferta de site · R$ 250" : "Estúdio de abordagem"} — {lead?.nome_fantasia || lead?.razao_social}</DialogTitle>
          <DialogDescription>{[lead?.segmento, lead?.bairro, lead?.cidade].filter(Boolean).join(" · ")}</DialogDescription>
        </DialogHeader>
        {!copies ? <div className="flex items-center gap-2 py-10 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Gerando peças…</div> : (
          <Tabs defaultValue="w">
            <TabsList><TabsTrigger value="w"><MessageCircle className="size-4" /> WhatsApp</TabsTrigger><TabsTrigger value="a"><Megaphone className="size-4" /> Anúncio</TabsTrigger><TabsTrigger value="e"><Mail className="size-4" /> E-mail</TabsTrigger></TabsList>
            <TabsContent value="w">
              <p className="mb-2 text-xs text-muted-foreground">Envie pelo WhatsApp da RF ({RF.telefone}) — abra o link num aparelho conectado a esse número.</p>
              <Peca c={by("WHATSAPP")} />
              {wa ? <Button asChild className="mt-3 bg-success text-success-foreground hover:bg-success/90"><a href={`https://wa.me/${wa}?text=${encodeURIComponent(by("WHATSAPP")?.mensagem_gerada ?? "")}`} target="_blank" rel="noreferrer" onClick={enviado}>Abrir WhatsApp do Lead</a></Button>
                : <p className="mt-3 text-xs text-muted-foreground">Este lead não tem telefone público válido.</p>}
            </TabsContent>
            <TabsContent value="a">
              {by("ANUNCIO_META_GOOGLE") && (
                <div className="mb-4 overflow-hidden rounded-lg border border-border bg-background">
                  <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">RF</span>
                    <div><p className="text-xs font-semibold">RF Soluções Elétricas</p><p className="text-[10px] text-muted-foreground">Patrocinado · {lead?.bairro || lead?.cidade}</p></div>
                  </div>
                  <p className="whitespace-pre-wrap px-3 py-3 text-sm">{by("ANUNCIO_META_GOOGLE")?.mensagem_gerada}</p>
                  <a href={RF.sitePredial} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-3 border-t border-border bg-muted px-3 py-3 transition-colors hover:bg-accent">
                    <div className="min-w-0"><p className="truncate text-[10px] uppercase text-muted-foreground">rf-offshore.com</p><p className="truncate text-sm font-semibold">{by("ANUNCIO_META_GOOGLE")?.headline}</p></div>
                    <span className="shrink-0 rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-transform group-hover:scale-105">Solicitar orçamento</span>
                  </a>
                </div>
              )}
              <Peca c={by("ANUNCIO_META_GOOGLE")} />
            </TabsContent>
            <TabsContent value="e">
              <Peca c={by("EMAIL")} />
              <Button asChild className="mt-3"><a href={`mailto:${lead?.email_publico ?? ""}?subject=${encodeURIComponent(by("EMAIL")?.headline ?? "")}&body=${encodeURIComponent(by("EMAIL")?.mensagem_gerada ?? "")}`} onClick={enviado}>Abrir e-mail{lead?.email_publico ? "" : " (sem e-mail público)"}</a></Button>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
