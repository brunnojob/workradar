import type { Json } from "@/integrations/supabase/types";

type PreservedLead = {
  status_funil: string;
  cnpj: string | null;
  razao_social: string | null;
  cnae_principal: string | null;
  dados_receita: Json | null;
  telefone_publico: string | null;
  email_publico: string | null;
};

export function preserveMapsLead<T extends { telefone_publico: string | null }>(incoming: T, existing?: PreservedLead) {
  if (!existing) return incoming;
  return {
    ...incoming,
    status_funil: existing.status_funil,
    cnpj: existing.cnpj,
    razao_social: existing.razao_social,
    cnae_principal: existing.cnae_principal,
    dados_receita: existing.dados_receita,
    telefone_publico: incoming.telefone_publico || existing.telefone_publico,
    email_publico: existing.email_publico,
  };
}