// Client-safe constants and pure business rules for WorkRadar.
export const RF = {
  nome: "RF SOLUÇÕES OFFSHORE | ELÉTRICAS",
  assinatura: "RF Soluções Elétricas | Offshore (CNPJ 45.393.750/0001-09)",
  cnpj: "45.393.750/0001-09",
  endereco: "Rua Doutor Pio Borges, 2055 - Pita, São Gonçalo - RJ, CEP 24410-000",
  enderecoCurto: "Rua Doutor Pio Borges 2055, Pita - SG - RJ",
  telefone: "(21) 99793-1473",
  whatsapp: "https://wa.me/5521997931473",
  site: "https://rf-offshore.com/",
  sitePredial: "https://rf-offshore.com/?servico=predial#predial-inicio",
  email: "atendimento@rf-offshore.com",
  base: { lat: -22.8339, lng: -43.0631 },
} as const;

export type Frente = "ELETRICA" | "COMERCIO" | "OFFSHORE";

export const FRENTES: { id: Frente; label: string; nichos: string[] }[] = [
  { id: "COMERCIO", label: "Elétrica Comercial/Predial", nichos: ["supermercado", "clínica", "condomínio", "restaurante", "academia"] },
  { id: "ELETRICA", label: "Indústria & Galpões", nichos: ["galpão", "oficina", "indústria"] },
  { id: "OFFSHORE", label: "Offshore & Naval", nichos: ["estaleiro", "base de apoio marítimo"] },
];

export type Zona = { id: string; label: string; cidade: string; lat: number; lng: number; bairros: string; raioPadrao: number };
export const ZONAS: Zona[] = [
  { id: "sg", label: "São Gonçalo", cidade: "São Gonçalo", lat: -22.8339, lng: -43.0631, bairros: "Pita, Alcântara, Centro, Neves, Mutondo, Colubandê", raioPadrao: 5 },
  { id: "niteroi", label: "Niterói", cidade: "Niterói", lat: -22.8833, lng: -43.1036, bairros: "Centro, Barreto, Ponta d'Areia, Fonseca, Região Oceânica", raioPadrao: 5 },
  { id: "icarai", label: "Icaraí", cidade: "Niterói", lat: -22.905, lng: -43.11, bairros: "Icaraí — alto padrão comercial e condomínios", raioPadrao: 2 },
  { id: "marica", label: "Maricá", cidade: "Maricá", lat: -22.9194, lng: -42.8186, bairros: "Centro, Itaipuaçu, Inoã, Ponta Negra", raioPadrao: 8 },
  { id: "leste", label: "Todas / Eixo Leste", cidade: "Leste Fluminense", lat: -22.8339, lng: -43.0631, bairros: "SG, Niterói, Icaraí e Maricá", raioPadrao: 15 },
  { id: "macae", label: "Macaé / Offshore", cidade: "Macaé", lat: -22.3708, lng: -41.7869, bairros: "Eixo offshore RJ", raioPadrao: 10 },
];

export const ETAPAS = [
  { id: "NOVO_LEAD", label: "Novo Lead" },
  { id: "CNPJ_ENRIQUECIDO", label: "CNPJ Enriquecido" },
  { id: "ABORDAGEM_ENVIADA", label: "Abordagem Enviada" },
  { id: "ORCAMENTO_VISITA", label: "Orçamento / Visita Técnica" },
  { id: "CONTRATO_FECHADO", label: "Contrato Fechado" },
] as const;
export type Etapa = (typeof ETAPAS)[number]["id"];

export function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Electrical criticality 0-30 per segment keyword. */
export function criticidadeSegmento(segmento: string): number {
  const s = segmento.toLowerCase();
  if (/(estaleiro|naval|shipyard|offshore|industri|galp|warehouse|hospital|supermerc|supermarket|frigor)/.test(s)) return 30;
  if (/(cl[ií]nic|clinic|dent|m[ée]dic|doctor|condom|apartments|academ|fitness|restaur|padaria|bakery|a[çc]ougue|butcher)/.test(s)) return 22;
  if (/(oficina|repair|craft|office|escrit|loja|shop|comerc)/.test(s)) return 15;
  return 8;
}

/** Score 0-100: public phone (35) + proximity to SG base (35, zero beyond 25 km) + segment criticality (30). */
export function scoreAderencia(input: { telefone?: string | null | undefined; lat?: number | null | undefined; lng?: number | null | undefined; segmento?: string | null | undefined }): number {
  const tel = (input.telefone ?? "").replace(/\D/g, "").length >= 10 ? 35 : 0;
  let prox = 0;
  if (input.lat != null && input.lng != null) {
    const d = distanciaKm(RF.base, { lat: input.lat, lng: input.lng });
    prox = Math.max(0, Math.round(35 * (1 - d / 25)));
  }
  return Math.min(100, tel + prox + criticidadeSegmento(input.segmento ?? ""));
}

export function telefoneWhats(tel: string | null | undefined): string | null {
  let d = (tel ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.length >= 12 && d.length <= 13 ? d : null;
}

export function limparCnpj(v: string): string | null {
  const d = v.replace(/\D/g, "");
  return d.length === 14 ? d : null;
}

function dorDoSegmento(segmento: string): string {
  const s = segmento.toLowerCase();
  if (/supermerc|supermarket|a[çc]ougue|padaria|frigor/.test(s)) return "evitar paradas por sobrecarga na refrigeração e perda de mercadoria";
  if (/cl[ií]nic|dent|m[ée]dic|doctor|hospital/.test(s)) return "garantir energia estável para equipamentos sensíveis e adequar o quadro elétrico às normas";
  if (/condom|apartments|edif/.test(s)) return "manutenção preventiva de quadros e áreas comuns para evitar multas e risco de incêndio";
  if (/restaur|food|bar|cafe/.test(s)) return "evitar quedas de disjuntor em horário de pico com cozinha, câmara fria e ar-condicionado";
  if (/academ|fitness|gym/.test(s)) return "dimensionar carga para ar-condicionado e equipamentos sem desarmes";
  if (/estaleiro|naval|shipyard|offshore|marit/.test(s)) return "suporte sênior em Elétrica e Instrumentação (E&I), comissionamento e manutenção naval";
  if (/galp|warehouse|industri|oficina|repair|craft/.test(s)) return "aumento de carga, montagem de quadros de comando e manutenção preventiva para não parar a operação";
  return "manutenção elétrica preventiva e adequação de quadros para evitar paradas e riscos";
}

export type CopyLead = { nome: string; bairro?: string | null; cidade?: string | null; segmento?: string | null };
export function gerarCopies(lead: CopyLead) {
  const local = lead.bairro || lead.cidade || "sua região";
  const seg = lead.segmento || "empresa";
  const dor = dorDoSegmento(seg);
  const whats = {
    canal: "WHATSAPP" as const,
    headline: `Abordagem para ${lead.nome}`,
    mensagem_gerada: `Olá, equipe ${lead.nome}! Tudo bem? Sou da RF Soluções, com base no Pita (São Gonçalo) e atendimento rápido em ${local}. Trabalhamos com ${seg.toLowerCase()} da região ajudando a ${dor}. Posso enviar uma proposta de visita técnica sem compromisso?\n\n${RF.assinatura}\n${RF.telefone}`,
    cta: "Abrir WhatsApp do Lead",
  };
  const anuncio = {
    canal: "ANUNCIO_META_GOOGLE" as const,
    headline: `Eletricista empresarial em ${local} — atendimento rápido`,
    mensagem_gerada: `⚡ ${seg} em ${local}: sua operação não pode parar!\n\n✅ Manutenção preventiva e corretiva\n✅ Quadros de comando e aumento de carga\n✅ Refrigeração comercial e automação\n\nNossa equipe técnica sênior ajuda a ${dor}. Base em São Gonçalo, atendimento rápido em toda a região.\n\n👉 Solicite seu orçamento: ${RF.sitePredial}`,
    cta: "Solicitar orçamento no site",
  };
  const email = {
    canal: "EMAIL" as const,
    headline: `Proposta técnica — manutenção elétrica para ${lead.nome}`,
    mensagem_gerada: `Prezados(as) da ${lead.nome},\n\nSomos a ${RF.nome}, com base operacional na ${RF.endereco}, e atendemos com agilidade Niterói, Icaraí, São Gonçalo e Maricá.\n\nIdentificamos que empresas do segmento de ${seg.toLowerCase()} em ${local} se beneficiam muito de um plano para ${dor}. Nossa equipe reúne mais de 17 anos de experiência sênior em Elétrica e Instrumentação (E&I), inclusive em ambientes offshore e industriais.\n\nProposta inicial:\n• Visita técnica de diagnóstico\n• Relatório de pontos críticos do quadro e da carga instalada\n• Plano de manutenção preventiva sob medida\n\nFicamos à disposição para agendar.\n\nAtenciosamente,\n${RF.nome}\nCNPJ ${RF.cnpj}\n${RF.telefone} | ${RF.email}\n${RF.site}`,
    cta: "Responder para agendar visita",
  };
  return [whats, anuncio, email];
}

/** Brazilian mobile numbers (DDD + 9 digits starting with 9) as wa.me-ready digits, deduplicated. */
export function celularesUnicos(tels: (string | null | undefined)[]): string[] {
  const out = new Set<string>();
  for (const t of tels) {
    const d = telefoneWhats(t);
    if (d && d.length === 13 && d[4] === "9") out.add(d);
  }
  return [...out];
}

export const PRECO_SITE = 250;
export function semSite(site: string | null | undefined): boolean {
  return !site?.trim();
}

export function gerarOfertaSite(lead: CopyLead) {
  const mensagem = `Olá, equipe ${lead.nome}! Sou da RF Soluções. Não encontramos um site informado no cadastro público da empresa; vocês já possuem um?\n\nSe ainda não, oferecemos a criação de um site por R$ ${PRECO_SITE}, com apresentação do negócio, descrição dos serviços, botão de WhatsApp e formulário para captar contatos de possíveis clientes (leads). Esses contatos ajudam sua equipe a receber pedidos e responder a interessados; não há garantia de vendas.\n\nPodemos conversar sobre o conteúdo, o prazo e eventuais custos de domínio e hospedagem antes de fechar?\n\n${RF.assinatura}\n${RF.telefone}\n${RF.site}`;
  return [
    { canal: "WHATSAPP" as const, headline: `Site para ${lead.nome} — R$ ${PRECO_SITE}`, mensagem_gerada: mensagem, cta: "Conversar sobre o site" },
    { canal: "ANUNCIO_META_GOOGLE" as const, headline: `Site para seu negócio — R$ ${PRECO_SITE}`, mensagem_gerada: `Apresente seus serviços e receba contatos de possíveis clientes. Site com botão de WhatsApp e formulário de interesse por R$ ${PRECO_SITE}. Conteúdo, prazo, domínio e hospedagem combinados antes da contratação. Saiba mais: ${RF.sitePredial}`, cta: "Solicitar orçamento no site" },
    { canal: "EMAIL" as const, headline: `Proposta de site — ${lead.nome}`, mensagem_gerada: mensagem, cta: "Conversar sobre o site" },
  ];
}

export const DIVULGACAO_NICHOS = [
  { nicho: "Supermercados", servico: "Manutenção elétrica de refrigeração" },
  { nicho: "Clínicas", servico: "Proteção elétrica para equipamentos sensíveis" },
  { nicho: "Condomínios", servico: "Manutenção de quadros e áreas comuns" },
  { nicho: "Restaurantes", servico: "Dimensionamento elétrico de cozinhas" },
  { nicho: "Academias", servico: "Adequação de carga para climatização" },
  { nicho: "Oficinas", servico: "Montagem de quadros de comando" },
  { nicho: "Indústrias", servico: "Automação e instrumentação industrial" },
  { nicho: "Estaleiros", servico: "Comissionamento elétrico naval" },
  { nicho: "Galpões", servico: "Aumento de carga elétrica" },
  { nicho: "Lojas", servico: "Criação de site com captação de leads" },
] as const;

export function gerarDivulgacaoDiaria(dia: string) {
  return DIVULGACAO_NICHOS.map(({ nicho, servico }, i) => ({
    nicho, servico, canal: "ANUNCIO_META_GOOGLE" as const,
    headline: `${nicho} — ${servico}`,
    mensagem_gerada: `${nicho}: ${servico.toLowerCase()} para seu negócio. ${i === 9 ? `Site por R$ ${PRECO_SITE}, com apresentação dos serviços, botão de WhatsApp e formulário de interesse. Prazo, domínio e hospedagem combinados antes de fechar; sem garantia de vendas.` : "Converse com a RF Soluções sobre as necessidades da sua operação e solicite uma proposta sob medida."}\n\n${RF.sitePredial}`,
    cta: "Solicitar orçamento", dia,
  }));
}

export function mesmaEmpresa(input: { nome: string; cidade: string; nomesReceita: (string | null | undefined)[]; cidadeReceita: string | null | undefined }): boolean {
  const normalize = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const nome = normalize(input.nome);
  const cidade = normalize(input.cidade);
  return Boolean(nome && cidade && cidade === normalize(input.cidadeReceita ?? "") && input.nomesReceita.some((n) => n && normalize(n) === nome));
}
