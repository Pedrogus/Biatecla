// src/shelf/Shelf.tsx
import { useState, type PointerEvent } from 'react';
import { tituloDoLivro, type Book } from '../drive/books';
import { formatarData, lerData, lerTags } from '../drive/metadata';

/** Cores de lombada; a mesma cor sempre para o mesmo livro. */
const PALETA = ['#7a2e3a', '#2f4f6f', '#3f6b4a', '#8a6a2f', '#5a3f6e', '#6b4a3a'];

function corDaLombada(id: string): string {
  let soma = 0;
  for (const letra of id) soma += letra.charCodeAt(0);
  return PALETA[soma % PALETA.length];
}

/** Só o mouse de verdade abre o card no hover; o toque usa o clique. */
function ehMouse(e: PointerEvent): boolean {
  return e.pointerType === 'mouse';
}

interface ShelfProps {
  books: Book[];
  onAbrir: (book: Book) => void;
}

/** RF-08 e RF-10: lombadas em pé; a selecionada vira card. */
export function Shelf({ books, onAbrir }: ShelfProps) {
  const [selecionado, setSelecionado] = useState<string | null>(null);

  if (books.length === 0) {
  return <p className="estante-vazia">Nenhum livro ainda. Use "Adicionar livro" para enviar o primeiro PDF.</p>;
  }

  return (
    <div className="estante">
      {books.map((book) => {
        const titulo = tituloDoLivro(book);
        const ativo = book.id === selecionado;

        return (
          <button
            key={book.id}
            type="button"
            className={ativo ? 'lombada card' : 'lombada'}
            style={{ backgroundColor: corDaLombada(book.id) }}
            title={ativo ? undefined : titulo}
            aria-expanded={ativo}
            onPointerEnter={(e) => ehMouse(e) && setSelecionado(book.id)}
            onPointerLeave={(e) => ehMouse(e) && setSelecionado(null)}
            onClick={() => (ativo ? onAbrir(book) : setSelecionado(book.id))}
          >
            {ativo ? <CardInfo book={book} titulo={titulo} /> : <span className="lombada-titulo">{titulo}</span>}
          </button>
        );
      })}
    </div>
  );
}

function CardInfo({ book, titulo }: { book: Book; titulo: string }) {
  const iso = lerData(book);
  const data = iso ? formatarData(iso) : null;
  const tags = lerTags(book);

  return (
    <>
      <span className="card-titulo">{titulo}</span>
      <span className="card-data">Data de criação: {data ?? 'Sem data'}</span>
      {tags.length > 0 && (
        <span className="card-tags">
          {tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </span>
      )}
      <span className="card-resumo">{book.description?.trim() || 'Sem resumo'}</span>
    </>
  );
}