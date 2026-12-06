import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Book } from '../drive/books';
import { gravarAgora, marcarPagina } from '../drive/progress';
import { downloadPdf, openPdf } from './pdf';
import { LetterMode } from './LetterMode';

const LIMITE_VOLTAR_MS = 1000;

interface ReaderProps {
  book: Book;
  paginaInicial: number;
  onVoltar: () => void;
  onErro: (err: unknown) => void;
}

export function Reader({ book, paginaInicial, onVoltar, onErro }: ReaderProps) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [saindo, setSaindo] = useState(false);

  const onErroRef = useRef(onErro);
  useEffect(() => {
    onErroRef.current = onErro;
  });

  // a página inicial só vale na abertura; guardada num ref para não refazer o download
  const inicialRef = useRef(paginaInicial);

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
        setPage(Math.min(Math.max(inicialRef.current, 1), aberto.numPages));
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

  function irPara(nova: number) {
    if (!doc || nova < 1 || nova > doc.numPages || nova === page) return;
    setPage(nova);
    marcarPagina(book.id, nova, doc.numPages);
  }

  async function handleVoltar() {
    setSaindo(true);
    // grava antes de sair, mas não segura a tela mais de 1 s (o local já guardou)
    const espera = new Promise<void>((resolve) => setTimeout(resolve, LIMITE_VOLTAR_MS));
    await Promise.race([gravarAgora().catch(() => undefined), espera]);
    onVoltar();
  }

  const titulo = book.name.replace(/\.pdf$/i, '');

  return (
    <div className="leitor">
      <header className="leitor-topo">
        <button type="button" onClick={handleVoltar} disabled={saindo} aria-label="Voltar para a estante">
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
          onAnterior={() => irPara(page - 1)}
          onProxima={() => irPara(page + 1)}
        />
      ) : (
        <p className="carregando">Abrindo o livro…</p>
      )}
    </div>
  );
}