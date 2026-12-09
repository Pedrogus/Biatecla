// src/search/search.ts
import { tituloDoLivro, type Book } from '../drive/books';
import { formatarData, lerData, lerTags } from '../drive/metadata';

export type Ordem = 'recentes' | 'az';

const SO_DATA = /^[\d/]+$/;
const ORDEM_PT = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

/** Minúsculas e sem acento: "Saudáde" e "SAUDADE" viram "saudade". */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** RF-16: trecho do título ou das tags, ou data em dd/mm/aaaa (inteira ou parcial). */
export function filtrarLivros(books: Book[], termo: string): Book[] {
  const t = termo.trim();
  if (!t) return books;

  if (SO_DATA.test(t)) {
    return books.filter((book) => {
      const iso = lerData(book);
      const data = iso ? formatarData(iso) : null;
      return data?.includes(t) ?? false;
    });
  }

  const palavras = normalizar(t).split(/\s+/);
  return books.filter((book) => {
    const texto = normalizar([tituloDoLivro(book), ...lerTags(book)].join(' '));
    return palavras.every((p) => texto.includes(p));
  });
}

/** RF-12: mais recentes primeiro (sem data no fim) ou A a Z ignorando acento. */
export function ordenarLivros(books: Book[], ordem: Ordem): Book[] {
  const porTitulo = (a: Book, b: Book) => ORDEM_PT.compare(tituloDoLivro(a), tituloDoLivro(b));
  const copia = [...books];

  if (ordem === 'az') return copia.sort(porTitulo);

  return copia.sort((a, b) => {
    const da = lerData(a);
    const db = lerData(b);
    if (da && db && da !== db) return da < db ? 1 : -1;
    if (da && !db) return -1;
    if (!da && db) return 1;
    return porTitulo(a, b);
  });
}