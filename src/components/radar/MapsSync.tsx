import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, LogIn, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { syncMaps } from "@/lib/radar.functions";
import type { Frente } from "@/lib/rf";

export function MapsSync({ zona, frente, nicho, raioKm, configured }: { zona: string; frente: Frente; nicho: string; raioKm: number; configured: boolean }) {
  const fn = useServerFn(syncMaps);
  const qc = useQueryClient();
  const [signed, setSigned] = useState(false);
  const [auto, setAuto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("brunnosilveirajob@gmail.com");
  const [password, setPassword] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const [status, setStatus] = useState("Atualização a cada hora enquanto esta página estiver aberta.");
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setSigned(Boolean(data.user)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSigned(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);
  const sync = async () => {
    if (!signed) { setOpen(true); return; }
    setBusy(true);
    try {
      const r = await fn({ data: { zona, frente, nicho, raioKm } });
      if (!r.ok) { setStatus(r.erro ?? "Falha na sincronização"); setAuto(false); toast.error(r.erro); }
      else {
        setStatus(r.cached ? "Esta busca já foi solicitada nesta hora; nova consulta na próxima hora." : `${r.encontrados} cadastros atualizados às ${new Date().toLocaleTimeString("pt-BR")}.`);
        await qc.invalidateQueries({ queryKey: ["leads"] });
      }
    } catch { setAuto(false); setStatus("Entre novamente para sincronizar."); toast.error("Não foi possível sincronizar. Confira seu acesso."); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (!auto || !signed || !configured) return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void sync(); }, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [auto, signed, configured, zona, frente, nicho, raioKm]);
  return <div className="flex flex-wrap items-center gap-3 border-b border-border py-3">
    <Button size="sm" variant="outline" disabled={busy || !configured} onClick={sync}>{busy ? <Loader2 className="size-4 animate-spin" /> : signed ? <RefreshCw className="size-4" /> : <LogIn className="size-4" />} {signed ? "Sincronizar Maps" : "Entrar para sincronizar Maps"}</Button>
    <label className="flex items-center gap-2 text-xs"><Switch checked={auto} disabled={!signed || !configured || busy} onCheckedChange={(value) => { setAuto(value); if (value) void sync(); }} aria-label="Sincronização automática" /> Automático · 1 hora</label>
    <p className="text-xs text-muted-foreground">{configured ? status : "Google Maps não conectado."}</p>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="z-[1100]">
      <DialogHeader><DialogTitle>Acesso ao Maps</DialogTitle><DialogDescription>Acesso por link de e-mail ou senha · Consultas do Google podem gerar custos.</DialogDescription></DialogHeader>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        try {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) { toast.error("E-mail ou senha inválidos. Use uma conta cadastrada neste projeto."); return; }
          setSigned(true); setPassword(""); setOpen(false); toast.success("Acesso confirmado. Você pode sincronizar o Maps.");
        } finally { setBusy(false); }
      }}><Input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setLinkSent(false); }} aria-label="E-mail de acesso" placeholder="E-mail" autoComplete="username" />
      <Button type="button" variant="outline" disabled={busy || linkSent || !email.trim()} onClick={async () => {
        setBusy(true);
        try {
          const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } });
          if (error) { toast.error("Não foi possível enviar o link. Confira o e-mail e a configuração de acesso do Supabase."); return; }
          setLinkSent(true); toast.success("Link de acesso solicitado. Confira seu e-mail.");
        } catch { toast.error("Não foi possível solicitar o link de acesso."); }
        finally { setBusy(false); }
      }}>{linkSent ? "Link solicitado" : "Enviar link de acesso"}</Button>
      <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Senha" placeholder="Senha (se já possui conta)" autoComplete="current-password" /><Button type="submit" disabled={busy}>Entrar com senha</Button></form>
    </DialogContent></Dialog>
  </div>;
}