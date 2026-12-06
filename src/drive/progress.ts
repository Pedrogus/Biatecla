import { driveFetch } from './api';

const UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3/';
const CHAVE_APARELHO = 'biatecla.deviceId';
const CHAVE_LOCAL = 'biatecla.progresso';
const ESPERA_GRAVACAO_MS = 3000;

export interface Marca {
  page: number;
  numPages: number;
  updatedAt: number;
}
export type Progresso = Record<string, Marca>; // chave = id do livro

let meuArquivoId: string | null = null;
let agendado: ReturnType<typeof setTimeout> | null = null;
let fila: Promise<void> = Promise.resolve();

function deviceId(): string {
  let id = localStorage.getItem(CHAVE_APARELHO);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CHAVE_APARELHO, id);
  }
  return id;
}

function nomeDoArquivo(): string {
  return `progress-${deviceId()}.json`;
}

export function lerLocal(): Progresso {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? '{}') as Progresso;
  } catch {
    return {};
  }
}

function gravarLocal(p: Progresso): void {
  localStorage.setItem(CHAVE_LOCAL, JSON.stringify(p));
}

/** Junta duas leituras, ficando com a marca mais recente de cada livro. */
function mesclar(a: Progresso, b: Progresso): Progresso {
  const resultado: Progresso = { ...a };
  for (const [id, marca] of Object.entries(b)) {
    const atual = resultado[id];
    if (!atual || marca.updatedAt > atual.updatedAt) resultado[id] = marca;
  }
  return resultado;
}

/** Lê o arquivo de cada aparelho na appDataFolder e mescla com o local (RF-21). */
export async function carregarProgresso(): Promise<Progresso> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: "name contains 'progress-'",
    fields: 'files(id,name)',
    pageSize: '100',
  });
  const res = await driveFetch(`files?${params}`);
  const { files } = (await res.json()) as { files: { id: string; name: string }[] };

  meuArquivoId = files.find((f) => f.name === nomeDoArquivo())?.id ?? null;

  let total = lerLocal();
  for (const arquivo of files) {
    const r = await driveFetch(`files/${arquivo.id}?alt=media`);
    total = mesclar(total, (await r.json()) as Progresso);
  }
  gravarLocal(total);
  return total;
}

/** Grava a página no aparelho na hora e agenda o envio ao Drive (RF-20). */
export function marcarPagina(bookId: string, page: number, numPages: number): void {
  const atual = lerLocal();
  atual[bookId] = { page, numPages, updatedAt: Date.now() };
  gravarLocal(atual);

  if (agendado) clearTimeout(agendado);
  agendado = setTimeout(() => {
    agendado = null;
    gravarAgora().catch(() => undefined); // se falhar, sobe na próxima vez (o local já guardou)
  }, ESPERA_GRAVACAO_MS);
}

/** Cancela o agendamento e envia já (usado ao sair do leitor, RF-22). */
export function gravarAgora(): Promise<void> {
  if (agendado) {
    clearTimeout(agendado);
    agendado = null;
  }
  fila = fila.catch(() => undefined).then(enviarAoDrive);
  return fila;
}

async function enviarAoDrive(): Promise<void> {
  const corpo = JSON.stringify(lerLocal());

  if (meuArquivoId) {
    await driveFetch(`${UPLOAD_BASE}files/${meuArquivoId}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: corpo,
    });
    return;
  }

  const metadados = { name: nomeDoArquivo(), parents: ['appDataFolder'] };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadados)], { type: 'application/json' }));
  form.append('file', new Blob([corpo], { type: 'application/json' }));

  const res = await driveFetch(`${UPLOAD_BASE}files?uploadType=multipart&fields=id`, {
    method: 'POST',
    body: form,
  });
  meuArquivoId = ((await res.json()) as { id: string }).id;
}