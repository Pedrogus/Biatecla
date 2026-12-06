import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Book } from '../drive/books';
import { downloadPdf, openPdf } from './pdf';
import { LetterMode } from './LetterMode';

interface ReaderProps {
  book: Book;
  onVoltar: () => void;
  onErro: (err: unknown) => void;
}

export function Reader({ book, onVoltar, onErro }: ReaderProps) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);

  // Guarda sempre a versão mais nova do onErro, sem refazer o download quando ele muda.
  const onErroRef = useRef(onErro);
  useEffect(() => {
    onErroRef.current = onErro;
  });

  useEffect(() => {
    let cancelado = false;
    let aberto: PDFDocumentProxy | null = null;

    void (async () => {
      try {
        const bytes = await downloadPdf(book.id);
        if (cancelado) return;
        aberto = await openPdf(bytes);
        if (cancelado) {
          void aberto.loadingTask.destroy();
          return;
        }
        setPage(1);
        setDoc(aberto);
      } catch (err) {
        if (!cancelado) onErroRef.current(err);
      }
    })();

    return () => {
      cancelado = true;
      void aberto?.loadingTask.destroy();
    };
  }, [book.id]);

  const titulo = book.name.replace(/\.pdf$/i, '');

  return (
    <div className="leitor">
      <header className="leitor-topo">
        <button type="button" onClick={onVoltar} aria-label="Voltar para a estante">
          &lt;
        </button>
        <h2>{titulo}</h2>
        {doc && (
          <span>
            {page} de {doc.numPages}
          </span>
        )}
      </header>

      {doc ? (
        <LetterMode
          doc={doc}
          page={page}
          onAnterior={() => setPage((p) => Math.max(p - 1, 1))}
          onProxima={() => setPage((p) => Math.min(p + 1, doc.numPages))}
        />
      ) : (
        <p className="carregando">Abrindo o livro…</p>
      )}
    </div>
  );
}