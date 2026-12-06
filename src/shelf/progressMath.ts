// src/shelf/progressMath.ts
import type { Book } from '../drive/books';
import type { Marca, Progresso } from '../drive/progress';

/** RF-19: página atual ÷ total × 100, arredondada. */
export function porcentagem(page: number, numPages: number): number {
  if (numPages <= 0) return 0;
  return Math.round((page / numPages) * 100);
}

/** O livro lido mais recentemente que ainda está na estante, ou null. */
export function ultimoLido(
  progresso: Progresso,
  books: Book[],
): { book: Book; marca: Marca } | null {
  let melhor: { book: Book; marca: Marca } | null = null;
  for (const book of books) {
    const marca = progresso[book.id];
    if (marca && (!melhor || marca.updatedAt > melhor.marca.updatedAt)) {
      melhor = { book, marca };
    }
  }
  return melhor;
}