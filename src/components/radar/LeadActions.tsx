import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, FileSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { enrichCnpj, deleteLead } from "@/lib/radar.functions";
import type { LeadRow } from "@/lib/queries";

export function CnpjButton({ lead }: { lead: LeadRow }) {
  const fn = useServerFn(enrichCnpj); const qc = useQueryClient();
  const [v, setV] = useState(lead.cnpj ?? ""); const [busy, setBusy] = useState(false); const [open, setOpen] = useState(false);
  const go = async () => {
    setBusy(true);
    const r = await fn({ data: { leadId: lead.id, cnpj: v } }).finally(() => setBusy(false));
    if (r.ok) { toast.success("Dados da Receita Federal salvos"); setOpen(false); qc.invalidateQueries({ queryKey: ["leads"] }); } else toast.error(r.erro);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button size="sm" variant="outline" className="h-7 px-2 text-xs"><FileSearch className="size-3.5" /> {lead.cnpj ? "CNPJ " + lead.cnpj : "Localizar CNPJ"}</Button></PopoverTrigger>
      <PopoverContent className="z-[1100] w-72 space-y-2">
        {lead.dados_receita && <p className="text-xs text-primary">Dados cadastrais consultados: {lead.razao_social}</p>}
        <p className="text-xs text-muted-foreground">{lead.cnpj ? "CNPJ disponível no cadastro. Consulte ou atualize os dados gratuitamente." : "CNPJ não informado pela fonte. Confira o nome e o endereço antes de associar um resultado."}</p>
        {!lead.cnpj && <Button asChild size="sm" variant="outline"><a href={`https://www.google.com/search?q=${encodeURIComponent([lead.nome_fantasia || lead.razao_social, lead.endereco, lead.cidade, "CNPJ"].filter(Boolean).join(" "))}`} target="_blank" rel="noreferrer">Pesquisar CNPJ no Google</a></Button>}
        <Input value={v} onChange={(e) => setV(e.target.value)} placeholder="00.000.000/0000-00" aria-label="CNPJ" />
        <Button size="sm" className="w-full" disabled={busy} onClick={go}>{busy ? "Consultando…" : "Consultar na Receita"}</Button>
      </PopoverContent>
    </Popover>
  );
}

export function OptOutButton({ lead }: { lead: LeadRow }) {
  const fn = useServerFn(deleteLead); const qc = useQueryClient();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground hover:text-destructive" aria-label="Opt-out / Excluir"><Trash2 className="size-3.5" /></Button></AlertDialogTrigger>
      <AlertDialogContent className="z-[1100]">
        <AlertDialogHeader><AlertDialogTitle>Opt-out / Excluir lead</AlertDialogTitle><AlertDialogDescription>Remove {lead.nome_fantasia || lead.razao_social} e todas as abordagens geradas para ele. Não dá para desfazer.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={async () => { await fn({ data: { leadId: lead.id } }); toast.success("Lead excluído"); qc.invalidateQueries({ queryKey: ["leads"] }); }}>Excluir</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
