import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { preserveMapsLead } from "./maps-merge";
import { ZONAS, ETAPAS, gerarCopies, gerarOfertaSite, gerarDivulgacaoDiaria, semSite, mesmaEmpresa, limparCnpj, scoreAderencia } from "./rf";

const db = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

export const listLeads = createServerFn({ method: "GET" }).handler(async () => {
  const s = await db();
  const { data, error } = await s.from("leads_b2b").select("*").order("score_aderencia", { ascending: false, nullsFirst: false }).limit(1000);
  if (error) throw new Error(error.message);
  const { count } = await s.from("campanhas_copy").select("id", { count: "exact", head: true });
  const { data: hist } = await s.from("historico_varreduras").select("*").order("executado_em", { ascending: false }).limit(8);
  return { leads: data ?? [], abordagens: count ?? 0, historico: hist ?? [], googleAtivo: Boolean(process.env["GOOGLE_MAPS_API_KEY"] && process.env["LOVABLE_API_KEY"]) };
});

export const runScan = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ zona: z.string(), frente: z.enum(["ELETRICA", "COMERCIO", "OFFSHORE"]), nicho: z.string().max(80), raioKm: z.number().min(1).max(25) }).parse(d))
  .handler(async ({ data }) => {
    const { overpass, withScore, brasilApi, receitaToLead } = await import("./radar.server");
    const zona = ZONAS.find((z) => z.id === data.zona);
    if (!zona) throw new Error("Região inválida");
    const fonte = "OpenStreetMap";
    let raw: Awaited<ReturnType<typeof overpass>> = [];
    try { raw = await overpass(zona.lat, zona.lng, data.raioKm, data.nicho, data.frente); }
    catch (e) { console.error(e); return { ok: false as const, erro: "O serviço de mapas público está ocupado. Tente mais tarde.", novos: 0, encontrados: 0, fonte }; }
    const seen = new Set<string>();
    const rows = raw.filter((r) => { const k = r.nome_fantasia.toLowerCase() + "|" + (r.latitude?.toFixed(3) ?? ""); if (seen.has(k) || seen.has(r.fonte_ref)) return false; seen.add(k); seen.add(r.fonte_ref); return true; })
      .map((r) => withScore(r, data.frente, zona.cidade));
    const s = await db();
    // Only CNPJs published by the source are queried; never guess from a business name.
    for (const row of rows.filter((r) => r.cnpj).slice(0, 10)) {
      if (!row.cnpj) continue;
      try {
        const receita = await brasilApi(row.cnpj);
        if (mesmaEmpresa({ nome: row.nome_fantasia, cidade: row.cidade, nomesReceita: [receita.nome_fantasia, receita.razao_social], cidadeReceita: receita.municipio })) {
          Object.assign(row, { cnae_principal: receitaToLead(receita).cnae_principal, dados_receita: receitaToLead(receita).dados_receita, razao_social: receita.razao_social });
        }
      } catch (e) { console.error(e); }
    }
    let novos = 0;
    if (rows.length) {
      const { data: ins, error } = await s.from("leads_b2b").upsert(rows, { onConflict: "fonte_ref", ignoreDuplicates: true }).select("id");
      if (error) throw new Error(error.message);
      novos = ins?.length ?? 0;
    }
    await s.from("historico_varreduras").insert({ regiao_alvo: zona.label, termo_busca: data.nicho || "(geral)", raio_km: data.raioKm, total_captado: novos, fonte_usada: fonte });
    return { ok: true as const, novos, encontrados: rows.length, fonte, erro: null };
  });

export const enrichCnpj = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ leadId: z.string().uuid(), cnpj: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const cnpj = limparCnpj(data.cnpj);
    if (!cnpj) return { ok: false as const, erro: "CNPJ precisa ter 14 dígitos." };
    const { brasilApi, receitaToLead } = await import("./radar.server");
    try {
      const r = await brasilApi(cnpj);
      const s = await db();
      const { data: cur } = await s.from("leads_b2b").select("status_funil,telefone_publico,email_publico,nome_fantasia,razao_social,cidade").eq("id", data.leadId).single();
      if (!cur) return { ok: false as const, erro: "Lead não encontrado." };
      const matched = [cur.nome_fantasia, cur.razao_social].some((nome) => nome && mesmaEmpresa({ nome, cidade: cur.cidade ?? "", nomesReceita: [r.nome_fantasia, r.razao_social], cidadeReceita: r.municipio }));
      if (!matched) return { ok: false as const, erro: "O nome e o município deste CNPJ não correspondem ao lead. Confira a empresa antes de associar." };
      const tel = cur?.telefone_publico || (r.ddd_telefone_1 ? r.ddd_telefone_1 : null);
      const { error } = await s.from("leads_b2b").update({ ...receitaToLead(r), cnpj, telefone_publico: tel, email_publico: cur?.email_publico || r.email || null, ...(cur?.status_funil === "NOVO_LEAD" ? { status_funil: "CNPJ_ENRIQUECIDO" } : {}) }).eq("id", data.leadId);
      if (error) return { ok: false as const, erro: error.code === "23505" ? "Esse CNPJ já está em outro lead." : error.message };
      return { ok: true as const, erro: null };
    } catch (e) { return { ok: false as const, erro: e instanceof Error ? e.message : "Falha na consulta" }; }
  });

export const importCnpjs = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ texto: z.string().max(20000) }).parse(d))
  .handler(async ({ data }) => {
    const cnpjs = [...new Set((data.texto.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g) ?? []).map((c) => c.replace(/\D/g, "")))].slice(0, 20);
    const { brasilApi, receitaToLead, geocode } = await import("./radar.server");
    const s = await db();
    let ok = 0; const falhas: string[] = [];
    for (const cnpj of cnpjs) {
      try {
        const r = await brasilApi(cnpj);
        const base = receitaToLead(r);
        const geo = await geocode([base.endereco, base.cidade, base.uf].filter(Boolean).join(", "));
        const seg = r.cnae_fiscal_descricao ?? "empresa";
        const { error } = await s.from("leads_b2b").upsert({ ...base, cnpj, nome_fantasia: r.nome_fantasia || r.razao_social || cnpj, segmento: seg, frente_negocio: "COMERCIO", latitude: geo?.lat ?? null, longitude: geo?.lng ?? null, telefone_publico: r.ddd_telefone_1 || null, email_publico: r.email || null, fonte_dados: "BrasilAPI (Receita)", status_funil: "CNPJ_ENRIQUECIDO", score_aderencia: scoreAderencia({ telefone: r.ddd_telefone_1, lat: geo?.lat, lng: geo?.lng, segmento: seg }) }, { onConflict: "cnpj" });
        if (error) throw new Error(error.message);
        ok++;
      } catch (e) { falhas.push(`${cnpj}: ${e instanceof Error ? e.message : "erro"}`); }
    }
    return { total: cnpjs.length, ok, falhas };
  });

export const generateCopies = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ leadId: z.string().uuid(), ofertaSite: z.boolean().default(false) }).parse(d))
  .handler(async ({ data }) => {
    const s = await db();
    const { data: lead, error } = await s.from("leads_b2b").select("*").eq("id", data.leadId).single();
    if (error || !lead) throw new Error("Lead não encontrado");
    if (data.ofertaSite && !semSite(lead.site)) throw new Error("Este cadastro já possui um site informado.");
    const copies = (data.ofertaSite ? gerarOfertaSite : gerarCopies)({ nome: lead.nome_fantasia || lead.razao_social || "sua empresa", bairro: lead.bairro, cidade: lead.cidade, segmento: lead.segmento });
    const { data: saved, error: e2 } = await s.from("campanhas_copy").insert(copies.map((c) => ({ ...c, lead_id: lead.id }))).select("*");
    if (e2) throw new Error(e2.message);
    return { lead, copies: saved ?? [] };
  });

export const updateStatus = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ leadId: z.string().uuid(), status: z.enum(ETAPAS.map((e) => e.id) as [string, ...string[]]) }).parse(d))
  .handler(async ({ data }) => {
    const s = await db();
    const { error } = await s.from("leads_b2b").update({ status_funil: data.status }).eq("id", data.leadId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLead = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ leadId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const s = await db();
    const { error } = await s.from("leads_b2b").delete().eq("id", data.leadId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const dailyDisclosure = createServerFn({ method: "POST" }).handler(async () => {
  const s = await db();
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const pecas = gerarDivulgacaoDiaria(dia);
  const { error } = await s.from("divulgacoes_diarias").upsert({ dia, pecas }, { onConflict: "dia", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  const { data: saved, error: readError } = await s.from("divulgacoes_diarias").select("dia,pecas").eq("dia", dia).single();
  if (readError || !saved) throw new Error("Não foi possível ler a divulgação salva.");
  const schema = z.array(z.object({ nicho: z.string(), servico: z.string(), canal: z.literal("ANUNCIO_META_GOOGLE"), headline: z.string(), mensagem_gerada: z.string(), cta: z.string(), dia: z.string() }));
  return { dia: saved.dia, pecas: schema.parse(saved.pecas) };
});

export const syncMaps = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ zona: z.string(), frente: z.enum(["ELETRICA", "COMERCIO", "OFFSHORE"]), nicho: z.string().trim().max(80), raioKm: z.number().min(1).max(25) }).parse(d))
  .handler(async ({ data }) => {
    const zona = ZONAS.find((z) => z.id === data.zona);
    if (!zona) throw new Error("Região inválida");
    const s = await db();
    const chave = JSON.stringify([data.zona, data.frente, data.nicho.toLowerCase(), data.raioKm, new Date().toISOString().slice(0, 13)]);
    const { error: lockError } = await s.from("maps_sincronizacoes").insert({ chave });
    if (lockError?.code === "23505") {
      const { data: cached, error } = await s.from("maps_sincronizacoes").select("resultado").eq("chave", chave).single();
      if (error) throw new Error(error.message);
      const parsed = z.object({ ok: z.boolean(), encontrados: z.number(), erro: z.string().nullable() }).safeParse(cached?.resultado);
      if (!parsed.success) return { ok: false, cached: true, encontrados: 0, erro: "Uma sincronização já está em andamento nesta hora. Aguarde." };
      return { ...parsed.data, cached: true };
    }
    if (lockError) throw new Error(lockError.message);
    try {
      const { googlePlaces, withScore } = await import("./radar.server");
      const raw = await googlePlaces(zona.lat, zona.lng, data.raioKm, `${data.nicho || "comércio"} em ${zona.label} RJ`, data.nicho);
      const rows = raw.map((r) => {
        const { email_publico: _email, ...row } = withScore(r, data.frente, zona.cidade);
        return row;
      });
      if (rows.length) {
        const { data: existing, error: readError } = await s.from("leads_b2b")
          .select("fonte_ref,status_funil,cnpj,razao_social,cnae_principal,dados_receita,telefone_publico,email_publico")
          .in("fonte_ref", rows.map((row) => row.fonte_ref));
        if (readError) throw new Error(readError.message);
        const merged = rows.map((row) => preserveMapsLead(row, existing?.find((lead) => lead.fonte_ref === row.fonte_ref)));
        const { error } = await s.from("leads_b2b").upsert(merged, { onConflict: "fonte_ref" });
        if (error) throw new Error(error.message);
      }
      const result = { ok: true, cached: false, encontrados: rows.length, erro: null };
      const { error } = await s.from("maps_sincronizacoes").update({ resultado: result }).eq("chave", chave);
      if (error) throw new Error(error.message);
      const { error: historyError } = await s.from("historico_varreduras").insert({ regiao_alvo: zona.label, termo_busca: data.nicho || "comércio", raio_km: data.raioKm, total_captado: rows.length, fonte_usada: "Google Places · sincronização" });
      if (historyError) throw new Error(historyError.message);
      return result;
    } catch (e) {
      console.error(e);
      const result = { ok: false, cached: false, encontrados: 0, erro: e instanceof Error ? e.message : "Falha na sincronização" };
      await s.from("maps_sincronizacoes").update({ resultado: result }).eq("chave", chave);
      return result;
    }
  });
