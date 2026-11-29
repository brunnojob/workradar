import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Download, Megaphone, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { dailyDisclosure } from "@/lib/radar.functions";

export function DailyDisclosure() {
  const fn = useServerFn(dailyDisclosure);
  const [result, setResult] = useState<Awaited<ReturnType<typeof dailyDisclosure>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const generate = async () => {
    setBusy(true);
    try { setResult(await fn()); setOpen(true); }
    catch { toast.error("Não foi possível salvar a divulgação diária."); }
    finally { setBusy(false); }
  };
  return <>
    <Button size="sm" onClick={generate} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Megaphone className="size-4" />} Divulgação Diária</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="z-[1100] max-h-[85dvh] max-w-3xl overflow-y-auto">
        <DialogHeader><DialogTitle>Divulgação Diária · {result?.dia}</DialogTitle><DialogDescription>10 nichos · 10 serviços · Salvo no Supabase · Não enviado</DialogDescription></DialogHeader>
        <Button variant="outline" size="sm" onClick={() => {
          if (!result) return;
          const text = result.pecas.map((p) => `${p.headline}\n\n${p.mensagem_gerada}`).join("\n\n--------------------\n\n");
          const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
          const a = document.createElement("a"); a.href = url; a.download = `divulgacao-${result.dia}.txt`; a.click(); URL.revokeObjectURL(url);
        }}><Download className="size-4" /> Baixar 10 abordagens (.txt)</Button>
        <div className="grid gap-3 sm:grid-cols-2">{result?.pecas.map((p) => <article key={p.nicho} className="space-y-2 rounded border border-border p-3">
          <h3 className="font-semibold text-primary">{p.nicho}</h3><p className="text-xs text-muted-foreground">{p.servico}</p>
          <p className="whitespace-pre-wrap text-sm">{p.mensagem_gerada}</p>
          <Button size="sm" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(`${p.headline}\n\n${p.mensagem_gerada}`); toast.success("Abordagem copiada"); } catch { toast.error("Não foi possível copiar."); } }}><Copy className="size-3.5" /> Copiar abordagem</Button>
        </article>)}</div>
      </DialogContent>
    </Dialog>
  </>;
}