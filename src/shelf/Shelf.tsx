// src/shelf/Shelf.tsx
import { tituloDoLivro, type Book } from '../drive/books';

/** Cores de lombada; a mesma cor sempre para o mesmo livro. */
const PALETA = ['#7a2e3a', '#2f4f6f', '#3f6b4a', '#8a6a2f', '#5a3f6e', '#6b4a3a'];

function corDaLombada(id: string): string {
  let soma = 0;
  for (const letra of id) soma += letra.charCodeAt(0);
  return PALETA[soma % PALETA.length];
}

interface ShelfProps {
  books: Book[];
  onAbrir: (book: Book) => void;
}

/** RF-08: fileira de lombadas em pé, com o título na vertical. */
export function Shelf({ books, onAbrir }: ShelfProps) {
  if (books.length === 0) {
    return <p>Nenhum livro ainda. Use "Adicionar livro" para enviar o primeiro PDF.</p>;
  }

  return (
    <div className="estante">
      {books.map((book) => {
        const titulo = tituloDoLivro(book);
        return (
          <button
            key={book.id}
            type="button"
            className="lombada"
            style={{ backgroundColor: corDaLombada(book.id) }}
            title={titulo}
            onClick={() => onAbrir(book)}
          >
            <span className="lombada-titulo">{titulo}</span>
          </button>
        );
      })}
    </div>
  );
}