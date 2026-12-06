import type { Book } from '../drive/books';

interface ShelfProps {
  books: Book[];
  onAbrir: (book: Book) => void;
}

export function Shelf({ books, onAbrir }: ShelfProps) {
  if (books.length === 0) {
    return <p>Nenhum livro ainda. Use "Adicionar livro" para enviar o primeiro PDF.</p>;
  }

  return (
    <ul className="estante">
      {books.map((book) => (
        <li key={book.id}>
          <button type="button" onClick={() => onAbrir(book)}>
            {book.name}
          </button>
        </li>
      ))}
    </ul>
  );
}