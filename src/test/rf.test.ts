import { describe, expect, it } from "vitest";
import { scoreAderencia, telefoneWhats, limparCnpj, RF, PRECO_SITE, semSite, gerarOfertaSite, gerarDivulgacaoDiaria, mesmaEmpresa } from "@/lib/rf";

describe("score de aderência", () => {
  it("lead com telefone, na base, segmento crítico chega a 100", () => {
    expect(scoreAderencia({ telefone: "(21) 99793-1473", lat: RF.base.lat, lng: RF.base.lng, segmento: "supermercado" })).toBe(100);
  });
  it("sem telefone e a mais de 25 km pontua só a criticidade", () => {
    expect(scoreAderencia({ telefone: null, lat: -22.37, lng: -41.78, segmento: "estaleiro" })).toBe(30);
  });
});

describe("helpers", () => {
  it("normaliza telefone para wa.me", () => {
    expect(telefoneWhats("(21) 99793-1473")).toBe("5521997931473");
    expect(telefoneWhats("123")).toBeNull();
  });
  it("aceita só CNPJ com 14 dígitos", () => {
    expect(limparCnpj("45.393.750/0001-09")).toBe("45393750000109");
    expect(limparCnpj("123")).toBeNull();
  });
});

import { celularesUnicos } from "@/lib/rf";
describe("exportação de celulares", () => {
  it("mantém só celulares, sem repetir", () => {
    expect(celularesUnicos(["(21) 99793-1473", "21 997931473", "(21) 2604-1234", null])).toEqual(["5521997931473"]);
  });
});

describe("oferta de site e divulgação diária", () => {
  it("oferece site por exatamente 250 reais", () => {
    expect(PRECO_SITE).toBe(250);
    expect(gerarOfertaSite({ nome: "Empresa" })[0]?.mensagem_gerada).toContain("R$ 250");
  });
  it("seleciona cadastros sem site, sem alegar ausência comprovada", () => {
    expect(semSite(null)).toBe(true);
    expect(semSite("   ")).toBe(true);
    expect(semSite("https://empresa.com.br")).toBe(false);
  });
  it("gera 10 nichos e 10 serviços diferentes", () => {
    const pecas = gerarDivulgacaoDiaria("2026-11-27");
    expect(pecas).toHaveLength(10);
    expect(new Set(pecas.map((p) => p.nicho)).size).toBe(10);
    expect(new Set(pecas.map((p) => p.servico)).size).toBe(10);
  });
});

describe("identificação segura de CNPJ", () => {
  it("aceita nome e município iguais apesar de acentos", () => {
    expect(mesmaEmpresa({ nome: "Clínica Saúde", cidade: "São Gonçalo", nomesReceita: ["CLINICA SAUDE"], cidadeReceita: "SAO GONCALO" })).toBe(true);
  });
  it("não associa outra empresa ou município apenas por nome parecido", () => {
    expect(mesmaEmpresa({ nome: "Clínica Saúde", cidade: "São Gonçalo", nomesReceita: ["CLINICA SAUDE"], cidadeReceita: "NITEROI" })).toBe(false);
    expect(mesmaEmpresa({ nome: "Clínica Saúde", cidade: "São Gonçalo", nomesReceita: ["CLINICA SAUDE NOVA"], cidadeReceita: "SAO GONCALO" })).toBe(false);
  });
});
