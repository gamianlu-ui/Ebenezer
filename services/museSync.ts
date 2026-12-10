// Sincronização do relatório com o servidor (API do Muse).
//
// O estado canônico fica no servidor (data/muse-state.json). O app:
//  - carrega o estado do servidor ao abrir (GET /api/muse/sync);
//  - busca atualizações por polling a cada poucos segundos, para que um
//    lançamento enviado pelo Muse apareça na tela sem recarregar;
//  - envia o estado local quando ele muda na tela (POST /api/muse/sync).
//
// Anti-loop: cada escrita no servidor incrementa `version`. O cliente só
// adota o estado do servidor quando a versão é maior que a última vista, e
// só envia o estado local informando a última versão vista. Se o servidor
// responder 409 (versão desatualizada), o cliente adota o estado do
// servidor e descarta o envio.
//
// Estes endpoints são só para o próprio app (mesma origem) e não usam
// Bearer. Chamadas de outra origem são recusadas pelo servidor (403).

import { Transaction } from '../types';

export interface MuseSyncState {
  version: number;
  updatedAt: string;
  month: string;
  year: string;
  previousBalance: number;
  logo: string;
  transactions: Transaction[];
}

export interface MuseSyncPayload {
  month: string;
  year: string;
  previousBalance: number;
  logo: string;
  transactions: Transaction[];
}

export async function fetchMuseSync(): Promise<MuseSyncState | null> {
  try {
    const res = await fetch('/api/muse/sync');
    if (!res.ok) return null;
    return (await res.json()) as MuseSyncState;
  } catch {
    return null;
  }
}

export async function pushMuseSync(
  version: number,
  state: MuseSyncPayload,
): Promise<{ ok: boolean; version?: number; conflict?: MuseSyncState | null }> {
  try {
    const res = await fetch('/api/muse/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, state }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 409) {
      return { ok: false, conflict: (data?.state as MuseSyncState) || null };
    }
    if (!res.ok) return { ok: false };
    return { ok: true, version: (data?.version as number) ?? version };
  } catch {
    return { ok: false };
  }
}
