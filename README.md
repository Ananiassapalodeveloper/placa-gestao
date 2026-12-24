# PLACA · Painel de gestão (protótipo funcional)

Next.js (App Router) + shadcn/ui + Tailwind v4 + Recharts. Tema claro/escuro. Dados em **Postgres** (`DATABASE_URL`); sem essa variável, em local, usa o ficheiro `data/db.json`. Ambos criam dados de demonstração no 1.º arranque.

## Arrancar
```bash
npm install
npm run dev        # http://localhost:3000
```
Painel: `admin@placa.ao` / `admin123`.
Contas da app (palavra-passe `123456`): cliente `demo@placa.ao`, proprietário `dono@placa.ao`.

## Fluxo implementado
1. **Proprietários**: só a equipa cria (Painel → Proprietários → Novo). Gera palavra-passe temporária e mensagem pronta (copiar / WhatsApp). 1.º acesso obriga a trocar a palavra-passe.
2. **Alojamento**: o proprietário submete pela app → fica **Em revisão** (invisível). Admin vê as fotos, confirma 3 pontos da política (sem nome, morada, contactos) e **publica**, ou **rejeita** com motivo (o proprietário vê e volta a submeter). Alterar fotos de um alojamento público volta a pô-lo em revisão.
3. **Cliente**: regista-se sozinho (com termos) → pesquisa (resultados grátis sem nome/telefone/GPS) → gera pagamento (referência / Multicaixa Express) → o servidor confirma (webhook; no painel há “Confirmar” para simular) → só então a API devolve os dados privados.
4. **Reserva**: 60 min (configurável) para o alojamento passar de Solicitada → Hospedado; senão **expira** e o quarto fica livre. Terminar/recusar/cancelar também liberta o quarto.
5. **Painel**: visão geral com gráficos, alojamentos, proprietários, utilizadores (histórico + bloquear), reservas (intervenção do admin), pagamentos, definições (preços, tempo da reserva, repor demo) e registo de actividade.

## API para a app (`/api/app/...`, Bearer token)
| Método | Rota | Quem |
|---|---|---|
| POST | auth/login · auth/register · auth/change-password | todos |
| POST | searches (resultados grátis) · payments · GET payments | cliente |
| GET | properties/:id (402 até pagamento confirmado) | cliente |
| POST/GET | reservations · DELETE reservations/:id | cliente |
| GET/POST | owner/properties · PATCH owner/properties/:id | proprietário |
| GET | owner/reservations · PATCH owner/reservations/:id (`checked_in`/`rejected`/`completed`) | proprietário |
| POST | /api/webhooks/payments (`x-webhook-secret`) | gateway |

Na app React Native, aponte `src/services/api.ts` a este servidor (`USE_MOCK=false`).

## Deploy na Vercel
Na Vercel o disco é só de leitura e cada pedido pode correr numa instância diferente, por isso **é obrigatório ter Postgres**:
1. Projecto na Vercel → **Storage → Create Database → Neon** e ligar ao projecto (cria `DATABASE_URL` sozinho).
2. **Settings → Environment Variables**: `PLACA_SECRET` (valor longo e aleatório) e `PLACA_WEBHOOK_SECRET`.
3. **Redeploy**. As tabelas e os dados de demonstração são criados no primeiro acesso.
Sem `DATABASE_URL` o painel mostra um aviso a explicar isto, em vez de falhar.

## Variáveis (`.env.local`)
Ver `.env.example`. Para testar Postgres localmente sem instalar nada: `node scripts/pg-local.mjs` e `DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5544/postgres?sslmode=disable PLACA_PG_POOL_MAX=1 npm run dev`.

## Testes
Com o servidor a correr em `PORT=3100`: `bash scripts/flow-test.sh` (API) e `python3 scripts/ui-test.py` (interface, requer Playwright + Chrome).

## Antes de produção
Migrar o documento JSON único para tabelas normalizadas (hoje o estado inteiro é um documento jsonb, suficiente para o protótipo), validar a assinatura real do gateway, mover as fotos (hoje em Postgres) para armazenamento de objectos, limitar tentativas de login e usar HTTPS. Os componentes shadcn estão escritos à mão (registo bloqueado no ambiente de criação); `components.json` permite `npx shadcn add` depois.
