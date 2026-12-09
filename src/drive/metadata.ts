// src/drive/metadata.ts
import type { Book } from './books';
import { driveFetch } from './api';


const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const CHAVE_TAG = /^t(\d+)$/;

const FORMATO_SP = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});


/** A data de criação guardada em appProperties.d (AAAA-MM-DD), ou null. */
export function lerData(book: Book): string | null {
  const d = book.appProperties?.d;
  return d && DATA_ISO.test(d) ? d : null;
}

/** '2026-12-04' → '04/12/2026', sem passar por Date (evita o erro de fuso). */
export function formatarData(iso: string): string | null {
  const partes = DATA_ISO.exec(iso);
  if (!partes) return null;
  const [, ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

/** Os valores de t1, t2, ... na ordem do número. */
export function lerTags(book: Book): string[] {
  return Object.entries(book.appProperties ?? {})
    .map(([chave, valor]) => ({ numero: CHAVE_TAG.exec(chave)?.[1], valor }))
    .filter((t): t is { numero: string; valor: string } => t.numero !== undefined)
    .sort((a, b) => Number(a.numero) - Number(b.numero))
    .map((t) => t.valor);
}

export function hojeEmSaoPaulo(agora: Date = new Date()): string {
  const partes = Object.fromEntries(FORMATO_SP.formatToParts(agora).map((p) => [p.type, p.value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
}

interface Campos {
  d?: string | null; // null apaga a data
  description?: string;
}

/** Grava data e/ou resumo e devolve o livro atualizado (RF-14, RF-15). */
export async function salvarMetadados(id: string, campos: Campos): Promise<Book> {
  const corpo: { appProperties?: Record<string, string | null>; description?: string } = {};
  if (campos.d !== undefined) corpo.appProperties = { d: campos.d };
  if (campos.description !== undefined) corpo.description = campos.description;

  const res = await driveFetch(`files/${id}?fields=id,name,description,appProperties`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  return (await res.json()) as Book;
}