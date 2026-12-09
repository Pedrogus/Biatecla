// src/shelf/ProgressBox.tsx
import { tituloDoLivro, type Book } from '../drive/books';
import type { Marca } from '../drive/progress';
import { porcentagem } from './progressMath';

interface ProgressBoxProps {
  book: Book;
  marca: Marca;
  onAbrir: (book: Book) => void;
}

/** RF-18: último livro lido, página atual e porcentagem; o clique continua a leitura. */
export function ProgressBox({ book, marca, onAbrir }: ProgressBoxProps) {
  const titulo = tituloDoLivro(book);
  const pct = porcentagem(marca.page, marca.numPages);

  return (
    <button
      type="button"
      className="quadro progresso"
      onClick={() => onAbrir(book)}
      aria-label={`Continuar ${titulo} na página ${marca.page}`}
    >
      <span className="mini-lombada" aria-hidden="true">
        {titulo}
      </span>
      <span className="progresso-info">
        <strong>{titulo}</strong>
        <span>Página atual = {marca.page}</span>
        <span className="progresso-pct">{pct}%</span>
        <progress value={marca.page} max={marca.numPages} />
      </span>
    </button>
  );
}