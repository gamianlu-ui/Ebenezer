/**
 * API do Muse — Relatório Financeiro IDM (versão do GitHub, só Igreja).
 *
 * Endpoints públicos (sem autenticação): /api/muse/manifest,
 * /api/muse/openapi.json e /api/muse/guide (são documentação).
 *
 * Endpoints com autenticação Bearer (chave em MUSE_API_KEY, variável de
 * ambiente — nunca colocar chave real neste arquivo): /api/muse/state e
 * /api/muse/command.
 *
 * Endpoints de sincronização do próprio frontend (mesma origem, sem
 * Bearer): GET/POST /api/muse/sync. Pedidos de outra origem (Origin ou
 * Referer diferentes do host) são recusados com 403.
 *
 * Estado canônico: fica no servidor, persistido em data/muse-state.json
 * (pasta data/ está no .gitignore e nunca deve ser versionada). O
 * frontend carrega esse estado ao abrir e busca atualizações por polling.
 * Cada escrita incrementa `version`, o que evita loops de sincronização:
 * o cliente só adota o estado do servidor quando a versão muda, e só
 * envia o estado local quando ele mudou depois da última versão vista.
 *
 * Linguagem natural: o comando em português usa o mesmo parser local do
 * app (tryLocalParse, em services/geminiService.ts), com as mesmas regras
 * de nomenclatura do SYSTEM_INSTRUCTION do server.ts.
 */
import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { tryLocalParse } from "../services/geminiService";

export const MUSE_TAB = "igreja";

export const MONTHS_PT = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export interface MuseTransaction {
  id: string;
  day: string;
  description: string;
  value: number;
  type: "ENTRADA" | "SAIDA";
  linkedId?: string;
  showInChurch?: boolean;
}

export interface MuseState {
  version: number;
  updatedAt: string;
  tab: "igreja";
  month: string;
  year: string;
  previousBalance: number;
  logo: string;
  transactions: MuseTransaction[];
}

const STATE_DIR = path.join(process.cwd(), "data");
const STATE_FILE = path.join(STATE_DIR, "muse-state.json");

const UNSUPPORTED_ACTIONS: Record<string, string> = {
  switch_tab: "trocar de aba — esta versão do app só tem a aba Igreja",
  add_fixed_shortcut: "atalhos fixos — não existem nesta versão do app",
  launch_fixed_shortcut: "atalhos fixos — não existem nesta versão do app",
  add_parameter: "parâmetros extras — não existem nesta versão do app",
};

function defaultState(): MuseState {
  const now = new Date();
  return {
    version: 0,
    updatedAt: new Date().toISOString(),
    tab: "igreja",
    month: MONTHS_PT[now.getMonth()],
    year: String(now.getFullYear()),
    previousBalance: 0,
    logo: "",
    transactions: [],
  };
}

function loadState(): MuseState {
  try {
    const raw = fs.readFileSync(STATE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<MuseState>;
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      tab: "igreja",
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      version: typeof parsed.version === "number" ? parsed.version : 0,
    };
  } catch {
    return defaultState();
  }
}

function saveState(state: MuseState): void {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
}

function touch(state: MuseState): MuseState {
  state.version += 1;
  state.updatedAt = new Date().toISOString();
  saveState(state);
  return state;
}

function publicState(state: MuseState) {
  return {
    tab: state.tab,
    month: state.month,
    year: state.year,
    previousBalance: state.previousBalance,
    logo: state.logo,
    transactions: state.transactions,
    version: state.version,
    updatedAt: state.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// Autenticação
// ---------------------------------------------------------------------------

function timingSafeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function requireMuseKey(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const configuredKey = process.env.MUSE_API_KEY;
  if (!configuredKey) {
    res.status(503).json({
      error:
        "MUSE_API_KEY não configurada no servidor. Configure a variável de ambiente MUSE_API_KEY antes de usar a API do Muse.",
    });
    return;
  }
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!token || !timingSafeEqual(token, configuredKey)) {
    res.status(401).json({ error: "Não autorizado. Envie Authorization: Bearer <chave>." });
    return;
  }
  next();
}

/** Recusa pedidos de sincronização vindos de outra origem. */
function requireSameOrigin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const host = req.get("host") || "";
  const check = (value: string | undefined): boolean => {
    if (!value) return true;
    try {
      return new URL(value).host === host;
    } catch {
      return false;
    }
  };
  if (!check(req.headers.origin) || !check(req.headers.referer)) {
    res.status(403).json({
      error: "Sincronização permitida só a partir do próprio app (mesma origem).",
    });
    return;
  }
  next();
}

// ---------------------------------------------------------------------------
// Validação
// ---------------------------------------------------------------------------

function normalizeMonth(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  const found = MONTHS_PT.find(
    (m) =>
      m.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === clean,
  );
  return found || null;
}

function normalizeDay(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 31) return null;
  return String(n).padStart(2, "0");
}

/** Dia atual no fuso do usuário (Parnaíba/Brasília), não no fuso do servidor. */
function saoPauloDay(offsetDays = 0): string {
  const shifted = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
  }).format(shifted);
}

function inferType(description: string): "ENTRADA" | "SAIDA" {
  const d = description
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  if (
    d.includes("DIZIMO") ||
    d.includes("OFERTA") ||
    d.includes("RECEITA") ||
    d.includes("ENTRADA") ||
    d.includes("DOACAO")
  ) {
    return "ENTRADA";
  }
  return "SAIDA";
}

function validateTransactionInput(
  input: unknown,
): { ok: boolean; tx?: Omit<MuseTransaction, "id">; error?: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Lançamento inválido: esperado um objeto." };
  }
  const raw = input as Record<string, unknown>;
  const description =
    typeof raw.description === "string" ? raw.description.trim().toUpperCase() : "";
  if (!description) {
    return { ok: false, error: "Lançamento inválido: 'description' é obrigatória." };
  }
  const value = Number(raw.value);
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: "Lançamento inválido: 'value' precisa ser um número maior que zero." };
  }
  let type: "ENTRADA" | "SAIDA";
  if (raw.type === "ENTRADA" || raw.type === "SAIDA") {
    type = raw.type;
  } else if (raw.type === undefined || raw.type === null || raw.type === "") {
    type = inferType(description);
  } else {
    return { ok: false, error: "Lançamento inválido: 'type' precisa ser ENTRADA ou SAIDA." };
  }
  const day = normalizeDay(raw.day) || saoPauloDay(0);
  const tx: Omit<MuseTransaction, "id"> = { day, description, value, type };
  if (typeof raw.linkedId === "string") tx.linkedId = raw.linkedId;
  if (typeof raw.showInChurch === "boolean") tx.showInChurch = raw.showInChurch;
  return { ok: true, tx };
}

function validateStateInput(
  input: unknown,
): { ok: boolean; state?: Pick<MuseState, "month" | "year" | "previousBalance" | "logo" | "transactions">; error?: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Estado inválido: esperado um objeto." };
  }
  const raw = input as Record<string, unknown>;
  const month = normalizeMonth(raw.month);
  if (!month) {
    return { ok: false, error: "Estado inválido: 'month' precisa ser um mês em português (ex.: Dezembro)." };
  }
  const year = String(raw.year ?? "");
  if (!/^\d{4}$/.test(year)) {
    return { ok: false, error: "Estado inválido: 'year' precisa ser um ano com 4 dígitos (ex.: 2026)." };
  }
  const previousBalance = Number(raw.previousBalance);
  if (!Number.isFinite(previousBalance) || previousBalance < 0) {
    return { ok: false, error: "Estado inválido: 'previousBalance' precisa ser um número maior ou igual a zero." };
  }
  const logo = typeof raw.logo === "string" ? raw.logo : "";
  if (!Array.isArray(raw.transactions)) {
    return { ok: false, error: "Estado inválido: 'transactions' precisa ser uma lista." };
  }
  const transactions: MuseTransaction[] = [];
  for (const item of raw.transactions as unknown[]) {
    const checked = validateTransactionInput(item);
    if (!checked.ok) return { ok: false, error: checked.error || "Lançamento inválido." };
    const id =
      item && typeof item === "object" && typeof (item as Record<string, unknown>).id === "string"
        ? ((item as Record<string, unknown>).id as string)
        : crypto.randomUUID();
    transactions.push({ id, ...checked.tx });
  }
  return { ok: true, state: { month, year, previousBalance, logo, transactions } };
}

// ---------------------------------------------------------------------------
// Linguagem natural (português)
// ---------------------------------------------------------------------------

const FILLER_WORDS = new Set([
  "hoje", "ontem", "agora", "igreja", "gastei", "paguei", "comprei", "recebi",
  "ganhei", "no", "na", "nos", "nas", "em", "de", "do", "da", "dos", "das",
  "o", "a", "os", "as", "um", "uma", "para", "pra", "com", "por", "r",
]);

function cleanNaturalText(text: string): { cleaned: string; dayOverride: string | null } {
  let dayOverride: string | null = null;
  let cleaned = text.toLowerCase();
  const hasExplicitDay = /\bdia\s*\d{1,2}\b/.test(cleaned) || /^\s*\d{1,2}\b/.test(cleaned);
  if (/\bontem\b/.test(cleaned)) {
    dayOverride = saoPauloDay(-1);
  } else if (/\bhoje\b/.test(cleaned) || !hasExplicitDay) {
    // Sem dia explícito, o dia é hoje (fuso de Brasília), não o do servidor.
    dayOverride = saoPauloDay(0);
  }
  cleaned = cleaned.replace(/\b(hoje|ontem)\b/g, " ");
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w && !FILLER_WORDS.has(w.replace(/[^a-zà-ú]/g, "")));
  return { cleaned: words.join(" "), dayOverride };
}

function parseHeaderText(
  text: string,
): { month?: string; year?: string; previousBalance?: number } | null {
  const lower = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const result: { month?: string; year?: string; previousBalance?: number } = {};
  for (const m of MONTHS_PT) {
    const plain = m.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (new RegExp(`\\b${plain}\\b`).test(lower)) {
      result.month = m;
      break;
    }
  }
  const yearMatch = lower.match(/\b(20\d{2})\b/);
  if (yearMatch) result.year = yearMatch[1];
  const saldoMatch = lower.match(/saldo anterior[^0-9]*([\d.,]+)/) || lower.match(/saldo[^0-9]*([\d.,]+)/);
  if (saldoMatch) {
    const parsed = Number(
      saldoMatch[1].replace(/\./g, "").replace(",", "."),
    );
    if (Number.isFinite(parsed)) result.previousBalance = parsed;
  }
  if (result.month || result.year || result.previousBalance !== undefined) return result;
  return null;
}

function parseNaturalLanguage(
  text: string,
):
  | { kind: "transaction"; tx: Omit<MuseTransaction, "id"> }
  | { kind: "header"; header: { month?: string; year?: string; previousBalance?: number } }
  | { kind: "error"; error: string } {
  const header = parseHeaderText(text);
  if (header && (header.month || header.previousBalance !== undefined)) {
    return { kind: "header", header };
  }
  const { cleaned, dayOverride } = cleanNaturalText(text);
  const parsed = tryLocalParse(cleaned);
  if (!parsed || !Array.isArray(parsed.transactions) || parsed.transactions.length === 0) {
    return {
      kind: "error",
      error:
        "Não entendi o lançamento. Diga o dia, a descrição e o valor — por exemplo: \"dia 10 dízimo 500 na igreja\" ou \"gastei 120 no supermercado hoje\".",
    };
  }
  const first = parsed.transactions[0] as {
    day?: string;
    description?: string;
    value?: number;
    type?: "ENTRADA" | "SAIDA";
  };
  const checked = validateTransactionInput({
    day: dayOverride || first.day,
    description: first.description,
    value: first.value,
    type: first.type,
  });
  if (!checked.ok) return { kind: "error", error: checked.error };
  return { kind: "transaction", tx: checked.tx };
}

// ---------------------------------------------------------------------------
// Documentação (manifesto, OpenAPI, guia)
// ---------------------------------------------------------------------------

const MANIFEST = {
  name: "Relatório Financeiro IDM — API do Muse",
  description:
    "API para o Muse ler o relatório financeiro da Igreja e preencher lançamentos automaticamente. Versão do GitHub: só a aba Igreja (sem aba Casa).",
  version: "1.0.0",
  tab: "igreja",
  auth: { type: "bearer", header: "Authorization: Bearer <MUSE_API_KEY>", env: "MUSE_API_KEY" },
  endpoints: {
    manifest: "GET /api/muse/manifest",
    openapi: "GET /api/muse/openapi.json",
    guide: "GET /api/muse/guide",
    state: "GET /api/muse/state",
    command: "POST /api/muse/command",
    syncGet: "GET /api/muse/sync",
    syncPost: "POST /api/muse/sync",
  },
  actions: {
    supported: [
      "add_transaction",
      "add_transactions",
      "update_transaction",
      "delete_transaction",
      "set_header",
      "clear_report",
      "replace_report",
    ],
    unsupported: Object.keys(UNSUPPORTED_ACTIONS),
  },
  notes: [
    "O estado canônico fica no servidor (data/muse-state.json) e o frontend sincroniza por polling.",
    "Lançamentos em linguagem natural seguem as regras de nomenclatura do app (dízimo -> DÍZIMOS, oferta -> OFERTAS, luz -> ENERGIA ELÉTRICA, água -> ÁGUA E ESGOTO, etc.).",
  ],
};

const OPENAPI = {
  openapi: "3.1.0",
  info: {
    title: "Relatório Financeiro IDM — API do Muse",
    version: "1.0.0",
    description:
      "Lê o relatório financeiro da Igreja e preenche lançamentos. Versão do GitHub: só a aba Igreja (sem aba Casa).",
  },
  servers: [{ url: "/" }],
  security: [{ bearerAuth: [] }],
  paths: {
    "/api/muse/manifest": {
      get: { summary: "Manifesto de descoberta da API", security: [], responses: { "200": { description: "Manifesto JSON" } } },
    },
    "/api/muse/openapi.json": {
      get: { summary: "Especificação OpenAPI 3.1", security: [], responses: { "200": { description: "OpenAPI JSON" } } },
    },
    "/api/muse/guide": {
      get: { summary: "Guia rápido em português", security: [], responses: { "200": { description: "Texto do guia" } } },
    },
    "/api/muse/state": {
      get: {
        summary: "Lê o estado atual do relatório (Igreja)",
        responses: {
          "200": { description: "Estado atual", content: { "application/json": { schema: { $ref: "#/components/schemas/MuseState" } } } },
          "401": { description: "Bearer inválido ou ausente" },
          "503": { description: "MUSE_API_KEY não configurada no servidor" },
        },
      },
    },
    "/api/muse/command": {
      post: {
        summary: "Executa um comando (estruturado ou em português)",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CommandRequest" } } },
        },
        responses: {
          "200": { description: "Comando aplicado", content: { "application/json": { schema: { $ref: "#/components/schemas/CommandResponse" } } } },
          "400": { description: "Comando inválido ou ação não suportada nesta versão" },
          "401": { description: "Bearer inválido ou ausente" },
          "404": { description: "Lançamento não encontrado (update/delete)" },
        },
      },
    },
    "/api/muse/sync": {
      get: {
        summary: "Sincronização do frontend (mesma origem, sem Bearer)",
        security: [],
        responses: { "200": { description: "Estado atual com versão" } },
      },
      post: {
        summary: "Envia o estado local do frontend (mesma origem, sem Bearer)",
        security: [],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/SyncRequest" } } },
        },
        responses: {
          "200": { description: "Estado aceito" },
          "403": { description: "Origem diferente do app" },
          "409": { description: "Versão desatualizada — o cliente deve adotar o estado retornado" },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "MUSE_API_KEY" },
    },
    schemas: {
      MuseTransaction: {
        type: "object",
        required: ["description", "value"],
        properties: {
          id: { type: "string" },
          day: { type: "string", description: "Dia do mês, 01 a 31" },
          description: { type: "string", example: "DÍZIMOS" },
          value: { type: "number", example: 500 },
          type: { type: "string", enum: ["ENTRADA", "SAIDA"] },
          linkedId: { type: "string" },
          showInChurch: { type: "boolean" },
        },
      },
      MuseState: {
        type: "object",
        properties: {
          tab: { type: "string", enum: ["igreja"] },
          month: { type: "string", example: "Dezembro" },
          year: { type: "string", example: "2026" },
          previousBalance: { type: "number" },
          logo: { type: "string" },
          transactions: { type: "array", items: { $ref: "#/components/schemas/MuseTransaction" } },
          version: { type: "integer", description: "Incrementa a cada escrita; evita loops de sincronização" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      CommandRequest: {
        type: "object",
        description: "Ou { text } em português, ou { action, ... } estruturado.",
        properties: {
          text: { type: "string", example: "dia 10 dízimo 500 na igreja" },
          action: {
            type: "string",
            enum: [
              "add_transaction",
              "add_transactions",
              "update_transaction",
              "delete_transaction",
              "set_header",
              "clear_report",
              "replace_report",
            ],
          },
          tab: { type: "string", enum: ["igreja"] },
          day: { type: "string" },
          description: { type: "string" },
          value: { type: "number" },
          type: { type: "string", enum: ["ENTRADA", "SAIDA"] },
          id: { type: "string" },
          transactions: { type: "array", items: { $ref: "#/components/schemas/MuseTransaction" } },
          month: { type: "string" },
          year: { type: "string" },
          previousBalance: { type: "number" },
          header: {
            type: "object",
            properties: {
              month: { type: "string" },
              year: { type: "string" },
              previousBalance: { type: "number" },
            },
          },
        },
      },
      CommandResponse: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          action: { type: "string" },
          version: { type: "integer" },
          updatedAt: { type: "string" },
          state: { $ref: "#/components/schemas/MuseState" },
          created: { type: "array", items: { $ref: "#/components/schemas/MuseTransaction" } },
          updated: { $ref: "#/components/schemas/MuseTransaction" },
          deletedId: { type: "string" },
        },
      },
      SyncRequest: {
        type: "object",
        required: ["version", "state"],
        properties: {
          version: { type: "integer", description: "Última versão vista pelo cliente" },
          state: {
            type: "object",
            required: ["month", "year", "previousBalance", "transactions"],
            properties: {
              month: { type: "string" },
              year: { type: "string" },
              previousBalance: { type: "number" },
              logo: { type: "string" },
              transactions: { type: "array", items: { $ref: "#/components/schemas/MuseTransaction" } },
            },
          },
        },
      },
    },
  },
};

const GUIDE = `Relatório Financeiro IDM — Guia rápido da API do Muse
============================================================

Versão do GitHub: só a aba Igreja. Não existe aba Casa nesta versão.

Autenticação
------------
Todas as chamadas de fora do app (Muse) precisam do cabeçalho:
  Authorization: Bearer <chave>
A chave é a variável de ambiente MUSE_API_KEY do servidor. Sem ela, ou
com ela errada, a resposta é 401. Sem a variável configurada, é 503.

Ler o estado atual (Igreja)
---------------------------
  GET /api/muse/state
Retorna mês, ano, saldo anterior e os lançamentos atuais.

Enviar um comando em português
------------------------------
  POST /api/muse/command
  { "text": "dia 10 dízimo 500 na igreja" }
  { "text": "gastei 120 no supermercado hoje" }
  { "text": "mês dezembro 2026 saldo anterior 500" }

As descrições seguem as regras do app: dízimo -> DÍZIMOS, oferta ->
OFERTAS, oferta de ceia -> OFERTA DO CULTO DE CEIA, luz/energia ->
ENERGIA ELÉTRICA, água -> ÁGUA E ESGOTO, gratificação/obreiro ->
GRATIFICAÇÃO DO OBREIRO, semidi/repasse -> REPASSE SEMIDI.

Enviar um comando estruturado
-----------------------------
  POST /api/muse/command
  { "action": "add_transaction", "tab": "igreja", "day": "10",
    "description": "OFERTAS", "value": 150, "type": "ENTRADA" }
  { "action": "set_header", "tab": "igreja", "month": "Dezembro",
    "year": "2026", "previousBalance": 500 }

Ações existentes: add_transaction, add_transactions,
update_transaction, delete_transaction, set_header, clear_report,
replace_report.

Ações que NÃO existem nesta versão: switch_tab, add_fixed_shortcut,
launch_fixed_shortcut, add_parameter e qualquer coisa da aba Casa.
Elas retornam erro 400 explicando que não existem nesta versão.

Sincronização com a tela
-------------------------
O estado canônico fica no servidor e a tela do app busca atualizações
sozinha a cada poucos segundos, então um lançamento enviado pelo Muse
aparece na tela sem recarregar a página. Mudanças feitas na tela também
vão para o servidor. Os endpoints GET/POST /api/muse/sync são só para o
próprio app (mesma origem) e não usam Bearer.
`;

// ---------------------------------------------------------------------------
// Comandos
// ---------------------------------------------------------------------------

function applyCommand(
  state: MuseState,
  body: Record<string, unknown>,
): { status: number; payload: Record<string, unknown> } {
  const respond = (status: number, extra: Record<string, unknown>) => ({
    status,
    payload: {
      ok: status === 200,
      version: state.version,
      updatedAt: state.updatedAt,
      state: publicState(state),
      ...extra,
    },
  });

  // Linguagem natural
  if (typeof body.text === "string" && body.text.trim()) {
    const parsed = parseNaturalLanguage(body.text);
    if (parsed.kind === "error") {
      return { status: 400, payload: { ok: false, error: parsed.error } };
    }
    if (parsed.kind === "header") {
      if (parsed.header.month) state.month = parsed.header.month;
      if (parsed.header.year) state.year = parsed.header.year;
      if (parsed.header.previousBalance !== undefined) {
        state.previousBalance = parsed.header.previousBalance;
      }
      touch(state);
      return respond(200, { action: "set_header" });
    }
    const created: MuseTransaction = { id: crypto.randomUUID(), ...parsed.tx };
    state.transactions.push(created);
    touch(state);
    return respond(200, { action: "add_transaction", created: [created] });
  }

  const action = body.action;
  if (typeof action !== "string" || !action) {
    return {
      status: 400,
      payload: {
        ok: false,
        error:
          "Comando inválido: envie { \"text\": \"...\" } em português ou { \"action\": \"...\" } estruturado.",
      },
    };
  }

  // Aba: só Igreja existe nesta versão
  if (body.tab !== undefined && body.tab !== "igreja") {
    return {
      status: 400,
      payload: {
        ok: false,
        error: `A aba '${String(body.tab)}' não existe nesta versão do app (só Igreja).`,
      },
    };
  }

  // Ações que não existem nesta versão
  if (action in UNSUPPORTED_ACTIONS) {
    return {
      status: 400,
      payload: {
        ok: false,
        error: `A ação '${action}' não existe nesta versão do app: ${UNSUPPORTED_ACTIONS[action]}.`,
      },
    };
  }

  switch (action) {
    case "add_transaction": {
      const checked = validateTransactionInput(body);
      if (!checked.ok) return { status: 400, payload: { ok: false, error: checked.error } };
      const created: MuseTransaction = { id: crypto.randomUUID(), ...checked.tx };
      state.transactions.push(created);
      touch(state);
      return respond(200, { action, created: [created] });
    }
    case "add_transactions": {
      if (!Array.isArray(body.transactions)) {
        return { status: 400, payload: { ok: false, error: "'transactions' precisa ser uma lista." } };
      }
      const created: MuseTransaction[] = [];
      for (const item of body.transactions as unknown[]) {
        const checked = validateTransactionInput(item);
        if (!checked.ok) return { status: 400, payload: { ok: false, error: checked.error } };
        created.push({ id: crypto.randomUUID(), ...checked.tx });
      }
      state.transactions.push(...created);
      touch(state);
      return respond(200, { action, created });
    }
    case "update_transaction": {
      if (typeof body.id !== "string" || !body.id) {
        return { status: 400, payload: { ok: false, error: "'id' do lançamento é obrigatório." } };
      }
      const tx = state.transactions.find((t) => t.id === body.id);
      if (!tx) {
        return { status: 404, payload: { ok: false, error: `Lançamento '${body.id}' não encontrado.` } };
      }
      const merged = {
        day: body.day !== undefined ? body.day : tx.day,
        description: body.description !== undefined ? body.description : tx.description,
        value: body.value !== undefined ? body.value : tx.value,
        type: body.type !== undefined ? body.type : tx.type,
      };
      const checked = validateTransactionInput(merged);
      if (!checked.ok) return { status: 400, payload: { ok: false, error: checked.error } };
      Object.assign(tx, checked.tx);
      touch(state);
      return respond(200, { action, updated: tx });
    }
    case "delete_transaction": {
      if (typeof body.id !== "string" || !body.id) {
        return { status: 400, payload: { ok: false, error: "'id' do lançamento é obrigatório." } };
      }
      const idx = state.transactions.findIndex((t) => t.id === body.id);
      if (idx === -1) {
        return { status: 404, payload: { ok: false, error: `Lançamento '${body.id}' não encontrado.` } };
      }
      state.transactions.splice(idx, 1);
      touch(state);
      return respond(200, { action, deletedId: body.id });
    }
    case "set_header": {
      const header = (body.header && typeof body.header === "object"
        ? (body.header as Record<string, unknown>)
        : body) as Record<string, unknown>;
      if (header.month !== undefined) {
        const month = normalizeMonth(header.month);
        if (!month) {
          return { status: 400, payload: { ok: false, error: "'month' precisa ser um mês em português (ex.: Dezembro)." } };
        }
        state.month = month;
      }
      if (header.year !== undefined) {
        const year = String(header.year);
        if (!/^\d{4}$/.test(year)) {
          return { status: 400, payload: { ok: false, error: "'year' precisa ser um ano com 4 dígitos (ex.: 2026)." } };
        }
        state.year = year;
      }
      if (header.previousBalance !== undefined) {
        const previousBalance = Number(header.previousBalance);
        if (!Number.isFinite(previousBalance) || previousBalance < 0) {
          return { status: 400, payload: { ok: false, error: "'previousBalance' precisa ser um número maior ou igual a zero." } };
        }
        state.previousBalance = previousBalance;
      }
      touch(state);
      return respond(200, { action });
    }
    case "clear_report": {
      state.transactions = [];
      touch(state);
      return respond(200, { action });
    }
    case "replace_report": {
      const header = (body.header && typeof body.header === "object"
        ? (body.header as Record<string, unknown>)
        : {}) as Record<string, unknown>;
      const checked = validateStateInput({
        month: header.month !== undefined ? header.month : body.month ?? state.month,
        year: header.year !== undefined ? header.year : body.year ?? state.year,
        previousBalance:
          header.previousBalance !== undefined
            ? header.previousBalance
            : body.previousBalance ?? state.previousBalance,
        logo: body.logo ?? state.logo,
        transactions: Array.isArray(body.transactions) ? body.transactions : [],
      });
      if (!checked.ok) return { status: 400, payload: { ok: false, error: checked.error } };
      state.month = checked.state.month;
      state.year = checked.state.year;
      state.previousBalance = checked.state.previousBalance;
      state.logo = checked.state.logo;
      state.transactions = checked.state.transactions;
      touch(state);
      return respond(200, { action });
    }
    default:
      return {
        status: 400,
        payload: {
          ok: false,
          error: `Ação desconhecida: '${action}'. Ações existentes: add_transaction, add_transactions, update_transaction, delete_transaction, set_header, clear_report, replace_report.`,
        },
      };
  }
}

// ---------------------------------------------------------------------------
// Registro das rotas
// ---------------------------------------------------------------------------

export function registerMuseApi(app: express.Express): void {
  let state = loadState();

  app.get("/api/muse/manifest", (_req, res) => res.json(MANIFEST));
  app.get("/api/muse/openapi.json", (_req, res) => res.json(OPENAPI));
  app.get("/api/muse/guide", (_req, res) =>
    res.type("text/plain; charset=utf-8").send(GUIDE),
  );

  app.get("/api/muse/state", requireMuseKey, (_req, res) => {
    res.json(publicState(state));
  });

  app.post("/api/muse/command", requireMuseKey, (req, res) => {
    if (!req.body || typeof req.body !== "object") {
      res.status(400).json({ ok: false, error: "Corpo JSON inválido." });
      return;
    }
    const result = applyCommand(state, req.body as Record<string, unknown>);
    res.status(result.status).json(result.payload);
  });

  app.get("/api/muse/sync", requireSameOrigin, (_req, res) => {
    res.json(publicState(state));
  });

  app.post("/api/muse/sync", requireSameOrigin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const clientVersion = Number(body.version);
    if (!Number.isInteger(clientVersion) || clientVersion < 0) {
      res.status(400).json({ ok: false, error: "'version' precisa ser um número inteiro maior ou igual a zero." });
      return;
    }
    if (clientVersion < state.version) {
      res.status(409).json({
        ok: false,
        error: "Versão desatualizada. Adote o estado retornado.",
        state: publicState(state),
      });
      return;
    }
    const checked = validateStateInput(body.state);
    if (!checked.ok) {
      res.status(400).json({ ok: false, error: checked.error });
      return;
    }
    state.month = checked.state.month;
    state.year = checked.state.year;
    state.previousBalance = checked.state.previousBalance;
    state.logo = checked.state.logo;
    state.transactions = checked.state.transactions;
    touch(state);
    res.json({ ok: true, ...publicState(state) });
  });
}
