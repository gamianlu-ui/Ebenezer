# API do Muse — Relatório Financeiro IDM (versão do GitHub)

Versão do GitHub: **só a aba Igreja**. Não existe aba Casa nesta versão.

## O que foi implementado

- `server/museApi.ts` — endpoints `/api/muse/*`, autenticação Bearer,
  persistência do estado no servidor e parser de comandos em português.
- `server.ts` — registra a API (`registerMuseApi(app)`).
- `services/museSync.ts` — cliente de sincronização usado pelo frontend.
- `App.tsx` — carrega o estado do servidor ao abrir, busca atualizações
  por polling (5 s) e envia mudanças da tela ao servidor (debounce 800 ms).
- `.gitignore` — pasta `data/` (estado do servidor) nunca é versionada.

## Endpoints

| Método | Rota | Autenticação |
| --- | --- | --- |
| GET | `/api/muse/manifest` | nenhuma (documentação) |
| GET | `/api/muse/openapi.json` | nenhuma (documentação) |
| GET | `/api/muse/guide` | nenhuma (documentação) |
| GET | `/api/muse/state` | Bearer `MUSE_API_KEY` |
| POST | `/api/muse/command` | Bearer `MUSE_API_KEY` |
| GET | `/api/muse/sync` | mesma origem, sem Bearer (só o frontend) |
| POST | `/api/muse/sync` | mesma origem, sem Bearer (só o frontend) |

Sem a chave, ou com ela errada: `401`. Sem `MUSE_API_KEY` configurada
no servidor: `503`. Chamada de sincronização vinda de outra origem: `403`.

## Ações do `POST /api/muse/command`

Existentes: `add_transaction`, `add_transactions`, `update_transaction`,
`delete_transaction`, `set_header`, `clear_report`, `replace_report`.
Também aceita `{ "text": "..." }` em português, por exemplo:

```json
{ "text": "dia 10 dízimo 500 na igreja" }
{ "text": "gastei 120 no supermercado hoje" }
{ "text": "mês dezembro 2026 saldo anterior 500" }
```

As descrições seguem as regras do app (dízimo → DÍZIMOS, oferta →
OFERTAS, oferta de ceia → OFERTA DO CULTO DE CEIA, luz/energia → ENERGIA
ELÉTRICA, água → ÁGUA E ESGOTO, gratificação/obreiro → GRATIFICAÇÃO DO
OBREIRO, semidi/repasse → REPASSE SEMIDI). O parser é o mesmo do app
(`tryLocalParse`, em `services/geminiService.ts`).

Não existem nesta versão (retornam erro 400 explicando): `switch_tab`,
`add_fixed_shortcut`, `launch_fixed_shortcut`, `add_parameter` e
qualquer coisa da aba Casa (`"tab": "casa"`).

Exemplo estruturado:

```json
{ "action": "add_transaction", "tab": "igreja", "day": "10",
  "description": "OFERTAS", "value": 150, "type": "ENTRADA" }
```

## Como funciona a sincronização

O estado canônico fica no servidor, no arquivo `data/muse-state.json`
(criado na primeira escrita). Cada escrita incrementa `version`.

- O Muse escreve pelo `/api/muse/command` (com Bearer) → versão sobe.
- A tela busca `GET /api/muse/sync` a cada 5 segundos e adota o estado
  do servidor quando a versão é maior que a última vista → o lançamento
  aparece na tela sem recarregar.
- Quando algo muda na tela, o app salva no localStorage (como antes) e
  envia o estado ao servidor com `POST /api/muse/sync`, informando a
  última versão vista. Se a versão estiver desatualizada, o servidor
  responde `409` com o estado atual e a tela adota o estado do servidor.
- Isso evita loops: um estado vindo do servidor nunca é reenviado.

Nada mudou nos fluxos existentes (Gemini, PDF, backup): o localStorage
continua sendo salvo do mesmo jeito, e a sincronização só acrescenta
leitura/escrita do estado no servidor.

## Variáveis de ambiente (no host do deploy)

- `MUSE_API_KEY` — **obrigatória** para a API do Muse. Chave Bearer que o
  Muse envia no cabeçalho `Authorization`. Gere uma chave longa e
  aleatória e guarde no cofre seguro; nunca coloque no código nem no Git.
- `GEMINI_API_KEY` — já usada pelo app (endpoints `/api/gemini/*`).
- `PORT` — o servidor escuta na porta 3000 por padrão.
- `NODE_ENV=production` — serve os arquivos de `dist/` e o `server.cjs`.

## Rodar localmente

```bash
npm install
npm run build
MUSE_API_KEY=<chave-de-teste> NODE_ENV=production node dist/server.cjs
```

Testes rápidos (com a chave de teste):

```bash
curl http://localhost:3000/api/muse/state
# -> 401 sem o cabeçalho Authorization

curl -H "Authorization: Bearer <chave-de-teste>" \
  http://localhost:3000/api/muse/state
# -> 200 com o estado atual

curl -X POST -H "Authorization: Bearer <chave-de-teste>" \
  -H "Content-Type: application/json" \
  -d '{"text": "dia 10 dízimo 500 na igreja"}' \
  http://localhost:3000/api/muse/command
# -> 200, cria o lançamento DÍZIMOS 500 ENTRADA no dia 10
```

## O que falta depois (não feito aqui)

1. Revisar o código e fazer o push para o GitHub (`gamianlu-ui/Ebenezer`).
2. Fazer o deploy num host (ex.: Render, Railway, VPS) com `npm run build`
   e `npm start`, configurando `MUSE_API_KEY` e `GEMINI_API_KEY` nas
   variáveis de ambiente do host.
3. Atualizar a conexão do Muse com a nova URL pública e a chave definitiva
   (a chave de teste usada aqui não vale para o deploy).
4. Testar no navegador: abrir o app publicado, confirmar que os dados
   aparecem e que um lançamento enviado pelo Muse surge na tela em até
   5 segundos.
