CREATE TABLE public.leads_b2b (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  razao_social text, nome_fantasia text, cnpj text UNIQUE, cnae_principal text, segmento text,
  frente_negocio text CHECK (frente_negocio IN ('ELETRICA','COMERCIO','OFFSHORE')),
  bairro text, cidade text, uf text DEFAULT 'RJ', endereco text,
  latitude double precision, longitude double precision,
  telefone_publico text, email_publico text, site text, fonte_dados text,
  fonte_ref text UNIQUE,
  status_funil text NOT NULL DEFAULT 'NOVO_LEAD',
  score_aderencia int, dados_receita jsonb,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leads_b2b_cidade_idx ON public.leads_b2b (cidade);
CREATE INDEX leads_b2b_status_idx ON public.leads_b2b (status_funil);
CREATE TABLE public.campanhas_copy (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads_b2b(id) ON DELETE CASCADE,
  canal text NOT NULL CHECK (canal IN ('WHATSAPP','EMAIL','ANUNCIO_META_GOOGLE')),
  headline text, mensagem_gerada text, cta text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX campanhas_copy_lead_idx ON public.campanhas_copy (lead_id);
CREATE TABLE public.historico_varreduras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  regiao_alvo text, termo_busca text, raio_km int, total_captado int, fonte_usada text,
  executado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.leads_b2b, public.campanhas_copy, public.historico_varreduras TO service_role;
ALTER TABLE public.leads_b2b ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campanhas_copy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_varreduras ENABLE ROW LEVEL SECURITY;