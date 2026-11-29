# WorkRadar

Radar B2B da RF Soluções Offshore | Elétricas, com dados reais de empresas, mapa, pipeline, consultas de CNPJ, exportação TXT e divulgação diária.

## Desenvolvimento

```sh
bun install
bun run dev
bun run test
```

TanStack Start, React, Tailwind CSS e Supabase. Configure as variáveis públicas do Supabase no ambiente local e os segredos somente no ambiente de servidor; nunca publique `.env`, credenciais, sessões ou exportações de leads.

## Dados e serviços

- Os dados permanecem no Supabase conectado ao projeto. Esta cópia de código não contém dados de empresas nem contas de usuários.
- Varredura gratuita via OpenStreetMap; consulta de CNPJ conhecido via BrasilAPI. Não há descoberta garantida de CNPJ por nome.
- Maps exige uma sessão Supabase verificada e conexão Google Maps. A atualização automática ocorre somente com a página aberta, após ativação, com deduplicação por busca e hora.
- Atualizações Maps preservam etapas comerciais e dados cadastrais consultados.
- A divulgação diária salva dez nichos e serviços diferentes; não envia mensagens automaticamente.
- WhatsApp abre a conta conectada ao aparelho; não é um serviço automático de disparo.

## Publicação e GitHub

Publique pelo Lovable. O banco já é independente da publicação do código. Configure os endereços autorizados de autenticação no Supabase para login por e-mail.

Uma cópia enviada pela API GitHub não cria sincronização contínua em duas vias. A sincronização permanente é configurada em Project settings → Git no Lovable e cria um novo repositório; não conecta um repositório existente.

## Acesso

O radar ainda expõe dados empresariais públicos e ações comerciais a quem acessa o aplicativo. O login atual protege consultas Maps, não todo o radar; configure controle de acesso antes de compartilhar dados privados.
