# Rupaid API

API pessoal de controle financeiro construída com **NestJS 12** (ESM), **TypeORM**, **PostgreSQL (Supabase)**, **`@nestjs/authentication`**, **Zod** e **Swagger**.

Permite registrar salário bruto/líquido por mês, lançar gastos em centavos nas categorias e métodos de pagamento do catálogo, e consultar métricas consolidadas no dashboard mensal. Cada usuário autenticado vê apenas os próprios salários e gastos.

---

## Pré-requisitos

- **Node.js 24+** (o projeto usa ESM e `--env-file-if-exists`)
- **npm**
- Um banco **PostgreSQL** no **Supabase** (veja o guia passo a passo em [docs/supabase.md](docs/supabase.md))

---

## Como rodar localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo para `.env`:

```bash
cp .env.example .env
```

Preencha os campos do `.env`:

| Variável | Obrigatória | Exemplo / Padrão | Descrição |
| --- | --- | --- | --- |
| `NODE_ENV` | Não | `development` | `development`, `test` ou `production` |
| `PORT` | Não | `3000` | Porta HTTP da API |
| `TZ` | Não | `America/Sao_Paulo` | Fuso horário da aplicação e da sessão PostgreSQL |
| `LOG_LEVEL` | Não | `log` | Nível mínimo de log: `debug`, `log`, `warn` ou `error`. Em produção use `log`; para investigar um problema, mude temporariamente para `debug` |
| `DATABASE_URL` | **Sim** | `postgresql://...` | Connection string do Supabase (ver [docs/supabase.md](docs/supabase.md)) |
| `DATABASE_SSL` | Não | `true` | Mantém SSL ativo para conexão com Supabase (`false` apenas para Postgres local sem SSL) |
| `JWT_SECRET` | **Sim** | *(mín. 32 chars)* | Chave HS256 para assinar tokens. Gere com `openssl rand -base64 32` |
| `JWT_TTL` | Não | `7d` | Tempo de expiração do access token (`15m`, `1d`, `7d`, etc.) |
| `CORS_ORIGINS` | Não | `http://localhost:4200` | Lista de origens permitidas separadas por vírgula |
| `SEED_EMAIL` | Seed | `voce@exemplo.com` | E-mail do seu usuário pessoal (usado só em `npm run seed`) |
| `SEED_PASSWORD` | Seed | `sua-senha-forte` | Senha do seu usuário pessoal (usado só em `npm run seed`) |
| `API_KEY_COINGECKO` | **Sim** | *(demo key)* | Chave Demo da CoinGecko para cotações de cripto |
| `API_KEY_BRAPIDEV` | **Sim** | *(token)* | Token da brapi.dev para ações, FIIs, ETFs e BDRs |
| `EVOLUTION_API_BASE_URL` | Não | `http://localhost:8081` | URL da Evolution API. No `docker compose`, o container usa `http://host.docker.internal:8081` |
| `EVOLUTION_API_KEY` | **Sim** | *(apikey)* | Chave da Evolution API (`apikey`) |
| `EVOLUTION_INSTANCE` | Não | *(vazio)* | Nome da instância. Vazio descobre a instância conectada |
| `MAIL_TRANSPORT` | Não | `file` | `file` grava `.eml` em `MAIL_DIRECTORY`; `smtp` envia de verdade. Vazio usa `smtp` quando `SMTP_URL` existe |
| `SMTP_URL` | SMTP | *(vazio)* | `smtp://usuario:senha@host:587` ou `smtps://usuario:senha@host:465`. No Docker Compose a API usa o Mailpit em `smtp://mail:1025` |
| `SMTP_STARTTLS` | Não | *(padrão do transporte)* | `required`, `opportunistic` ou `never`. O Mailpit do Compose usa `never` |
| `MAIL_FROM` | Não | `Rupaid <vitaocap123@gmail.com>` | Remetente dos e-mails |
| `MAIL_DIRECTORY` | Não | `var/mail` | Pasta dos `.eml` quando o transporte é `file` |

> **Atenção:** o `.env` está no `.gitignore` e nunca deve ser versionado.

### 3. Rodar a migration inicial

Cria as tabelas `users`, `salaries`, `categories`, `payment_methods` e `expenses` no PostgreSQL (incluindo recorrência), e popula os catálogos fixos:

```bash
npm run migration:run
```

### 4. Criar seu usuário (seed)

Executa o seed idempotente usando `SEED_EMAIL` e `SEED_PASSWORD` do `.env` (se o usuário já existir, apenas atualiza a senha) e garante os catálogos de categorias e métodos de pagamento:

```bash
npm run seed
```

### 5. Subir a API

```bash
# Desenvolvimento (watch mode)
npm run start:dev
```

A API estará disponível em `http://localhost:3000` e a documentação interativa (Swagger) em:

- **Swagger UI:** `http://localhost:3000/docs`
- **Liveness:** `GET http://localhost:3000/health`
- **Readiness (checa conexão com o banco):** `GET http://localhost:3000/ready`

---

## Como autenticar e testar rapidamente

Todas as rotas de domínio exigem `Authorization: Bearer <accessToken>` (exceto `POST /auth/login`, `GET /health` e `GET /ready`).

### 1. Fazer login

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"voce@exemplo.com","password":"sua-senha-forte"}'
```

Resposta (`200 OK`):

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 604800
}
```

### 2. Usar o token nas rotas protegidas

No Swagger (`/docs`), clique em **Authorize** e cole o `accessToken`. Via `curl`:

```bash
TOKEN="SEU_ACCESS_TOKEN"

# Cadastrar salário do mês (valores em centavos: R$ 10.000,00 = 1000000)
curl -X PUT http://localhost:3000/salaries/2027-01 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"grossCents": 1000000, "netCents": 780000}'

# Listar categorias e metodos de pagamento do catalogo
curl http://localhost:3000/categories \
  -H "Authorization: Bearer $TOKEN"
curl http://localhost:3000/payment-methods \
  -H "Authorization: Bearer $TOKEN"

# Consultar dashboard do mês
curl http://localhost:3000/dashboard/2027-01 \
  -H "Authorization: Bearer $TOKEN"
```

---

## Endpoints da API

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | Pública | Verifica se o processo está no ar |
| `GET` | `/ready` | Pública | Verifica se o banco responde (`SELECT 1`) |
| `POST` | `/auth/login` | Pública | Autentica e retorna o JWT (`200 OK`) |
| `GET` | `/me` | Bearer | Perfil do usuário autenticado (CPF, telefone, aniversário, canal e frequência do resumo) |
| `PATCH` | `/me` | Bearer | Atualiza CPF, telefone, aniversário, canal (`WHATSAPP`, `EMAIL`, `BOTH`) e frequência (`WEEKLY`, `MONTHLY`) |
| `POST` | `/notifications/weekly-summary` | Bearer | Envia agora o resumo no canal e na frequência salvos no perfil |
| `GET` | `/salaries` | Bearer | Histórico de salários, do mais recente para o mais antigo |
| `GET` | `/salaries/:month` | Bearer | Consulta o salário vigente no mês (`YYYY-MM`), repetindo o último valor cadastrado |
| `PUT` | `/salaries/:month` | Bearer | Define o salário a partir do mês (`YYYY-MM`); os meses seguintes seguem esse valor até nova atualização |
| `GET` | `/categories` | Bearer | Lista o catálogo fixo de categorias |
| `GET` | `/payment-methods` | Bearer | Lista o catálogo fixo de métodos de pagamento |
| `GET` | `/expenses` | Bearer | Lista os gastos do usuário (filtros opcionais: `?month=YYYY-MM&categoryId=<uuid>`). Com `month`, inclui recorrências e o valor do mês |
| `POST` | `/expenses` | Bearer | Lança um gasto (`amountCents`, `date`, `categoryId`, `paymentMethodId`, `type`, `recurrence` opcional) |
| `PATCH` | `/expenses/:id` | Bearer | Edita um gasto do usuário (`cancelledAt` cancela ou reativa uma recorrência) |
| `DELETE` | `/expenses/:id` | Bearer | Remove um gasto do usuário |
| `GET` | `/dashboard/:month` | Bearer | Métricas consolidadas do mês (`YYYY-MM`) do usuário |
| `GET` | `/investments/overview` | Bearer | Visão geral da aba de investimentos (macro, índices e tops) |
| `GET` | `/investments/macro` | Bearer | Selic, IPCA e dólar PTAX |
| `GET` | `/investments/crypto` | Bearer | Top criptos ou busca (`?limit=&search=`) |
| `GET` | `/investments/crypto/:id` | Bearer | Detalhe de uma cripto, com máxima/mínima 24h e série padrão de 3 meses |
| `GET` | `/investments/crypto/:id/history` | Bearer | Série histórica da cripto para gráfico (`?range=1d\|5d\|1mo\|3mo\|6mo\|1y`) |
| `GET` | `/investments/assets` | Bearer | Top ou busca de ações, FIIs, ETFs e BDRs (`?type=&limit=&search=`) |
| `GET` | `/investments/assets/:ticker` | Bearer | Detalhe completo do ativo da B3: OHLC, 52 semanas, perfil, indicadores, proventos, série de 3 meses e fundamentos de FII quando houver |
| `GET` | `/investments/assets/:ticker/history` | Bearer | Série histórica OHLCV do ativo para gráfico (`?range=1d\|5d\|1mo\|3mo\|6mo\|1y`) |

**Convenções importantes:**
- Valores de salário e gastos são inteiros em **centavos** (`R$ 49,90` = `4990`). Preços de mercado da aba de investimentos vêm em reais decimais (`priceBrl`).
- A aba de investimentos lê cache interno (cotações 5 min, listas e históricos 15 min, macro 6 h, CVM 24 h) para não bater nas APIs externas a cada request. No gráfico, use `history.points[].closeBrl` (e `date`/`at` no eixo).
- Categorias e métodos de pagamento são catálogos somente leitura (`PIX`, `CREDIT`, `DEBIT`, `BOLETO`, `VOUCHER`, `CASH`, `TRANSFER`, `OTHER`).
- `type`: `FIXED` ou `VARIABLE`.
- `recurrence`: `NONE` (padrão), `MONTHLY` ou `YEARLY`. Mensal cobra o valor cheio todo mês; anual rateia em 12 meses e renova até cancelar com `cancelledAt`.
- Salário vale a partir do mês em que foi definido e segue nos meses seguintes até você atualizar. A versão anterior fica em `GET /salaries`.
- Salários e gastos ficam isolados por usuário autenticado.
- Em `PATCH /me`, escolha `notifyChannel` (`WHATSAPP`, `EMAIL` ou `BOTH`) e `summaryFrequency` (`WEEKLY` ou `MONTHLY`). WhatsApp exige `phone`. O HTML do e-mail é montado pela API. Semanal sai domingo às 20:00; mensal sai no último dia do mês às 20:00 (`America/Sao_Paulo`). O CPF fica no perfil e não entra na mensagem.

---

## Scripts disponíveis

```bash
npm run start:dev          # Inicia em modo desenvolvimento com watch
npm run build              # Compila TypeScript para dist/
npm run start:prod         # Executa a versão compilada (node dist/main)
npm run lint               # Executa oxlint com checagem de tipos
npm test                   # Roda os testes unitários (Vitest)
npm run test:cov           # Roda os testes unitários e gera relatório de cobertura
npm run test:e2e           # Roda os testes e2e (Vitest + Supertest)
npm run migration:run      # Aplica migrations pendentes no banco
npm run migration:revert   # Reverte a última migration aplicada
npm run migration:generate -- src/database/migrations/NomeDaMigration
npm run seed               # Cria/atualiza o usuário pessoal definido no .env
```

### Logs para debug em produção

A API usa o `Logger` do NestJS com saída JSON em produção. Cada requisição deixa um rastro em camadas:

1. **`HttpLoggingInterceptor`** — método, URL, controller, handler, status, duração e `userId` (ignora `/health` e `/ready`)
2. **Controller** — rota chamada e parâmetros relevantes (`debug`)
3. **Service** — regra de negócio, conflitos e recursos inexistentes
4. **Repository** — consulta executada no banco (`debug`)

Erros `4xx` e `5xx` também passam pelo `GlobalExceptionFilter`. Senhas, tokens e o header `Authorization` são mascarados automaticamente.

### Visualizar cobertura linha por linha (coverage)

O comando `npm run test:cov` exibe o resumo no terminal (com a coluna `Uncovered Line #s`) e gera o relatório HTML interativo em `coverage/index.html`. Para abrir no navegador (funciona inclusive com navegadores em Flatpak/sandbox no Linux):

```bash
npm run test:cov
python3 -m http.server 8080 -d coverage
```

Depois acesse `http://localhost:8080` no navegador. Para ver a cobertura pelos testes E2E:

```bash
npx vitest run --config ./vitest.config.e2e.ts --coverage
```

---

## Deploy (Docker / Produção)

O repositório inclui um `Dockerfile` multi-stage e um `docker-compose.yml` prontos para subir a API:

```bash
# Subir em segundo plano com Docker Compose (lê o .env da raiz)
docker compose up --build -d

# Caixa de entrada local do Mailpit (SMTP de teste)
# http://localhost:8025

# Ver logs
docker compose logs -f api

# Parar o container
docker compose down
```

Para rodar migrations usando o próprio container antes de subir uma nova versão:

```bash
docker compose run --rm api node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
```

Ao subir em um provedor (Railway, Render, Fly.io, VPS, etc.):
1. Configure as variáveis de ambiente no painel do provedor (com `NODE_ENV=production`, um `JWT_SECRET` forte de produção e `JWT_TTL` mais curto, ex. `1h` ou `1d`).
2. Execute `npm run migration:run` como etapa de release antes de subir a nova versão.
3. Configure o health check do provedor em `/health` (liveness) e `/ready` (readiness).

---

## Documentação adicional

- [docs/supabase.md](docs/supabase.md) — Passo a passo completo para criar e conectar o banco no Supabase.
- [docs/rupaid.md](docs/rupaid.md) — Especificação original do projeto e roadmap pós-V1.
