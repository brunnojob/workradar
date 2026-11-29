import { describe, expect, it } from "vitest";
import { preserveMapsLead } from "@/lib/maps-merge";

const existing = {
  status_funil: "CONTRATO_FECHADO", cnpj: "45393750000109", razao_social: "RF",
  cnae_principal: "4321500", dados_receita: { situacao: "ATIVA" },
  telefone_publico: "21997931473", email_publico: "atendimento@rf-offshore.com",
};

describe("sincronização Maps", () => {
  it("preserva a etapa comercial ao atualizar uma empresa", () => {
    expect(preserveMapsLead({ telefone_publico: null }, existing)).toHaveProperty("status_funil", "CONTRATO_FECHADO");
  });
  it("preserva o CNPJ consultado ao atualizar uma empresa", () => {
    expect(preserveMapsLead({ telefone_publico: null }, existing)).toHaveProperty("cnpj", "45393750000109");
  });
  it("mantém o telefone anterior quando a fonte não informa outro", () => {
    expect(preserveMapsLead({ telefone_publico: null }, existing).telefone_publico).toBe("21997931473");
  });
  it("atualiza telefone quando a fonte fornece um novo", () => {
    expect(preserveMapsLead({ telefone_publico: "21988881234" }, existing).telefone_publico).toBe("21988881234");
  });
});