// src/reader/Reader.tsx
import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { tituloDoLivro, type Book } from '../drive/books';
import { gravarAgora, marcarPagina } from '../drive/progress';
import { downloadPdf, openPdf } from './pdf';
import { useCelular } from './hooks';
import { BookMode } from './BookMode';
import { LetterMode } from './LetterMode';

const LIMITE_VOLTAR_MS = 1000;

type Modo = 'livro' | 'carta';

interface ReaderProps {
  book: Book;
  paginaInicial: number;
  onVoltar: () => void;
  onErro: (err: unknown) => void;
  onDetalhes: () => void;
}

export function Reader({ book, paginaInicial, onVoltar, onErro, onDetalhes }: ReaderProps) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [modo, setModo] = useState<Modo>('carta'); // salvar a escolha é o RF-26 (Fase 2)
  const [saindo, setSaindo] = useState(false);

  const ehCelular = useCelular();
  const modoEfetivo: Modo = ehCelular ? 'carta' : modo; // RF-28
  const passo = modoEfetivo === 'livro' ? 2 : 1;

  const onErroRef = useRef(onErro);
  useEffect(() => {
    onErroRef.current = onErro;
  });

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

  const anterior = () => irPara(Math.max(page - passo, 1));
  const proxima = () => irPara(page + passo);

  async function handleVoltar() {
    setSaindo(true);
    const espera = new Promise<void>((resolve) => setTimeout(resolve, LIMITE_VOLTAR_MS));
    await Promise.race([gravarAgora().catch(() => undefined), espera]);
    onVoltar();
  }

  function contador(total: number): string {
    if (modoEfetivo === 'livro' && page + 1 <= total) return `${page} e ${page + 1} de ${total}`;
    return `${page} de ${total}`;
  }

  return (
    <div className="leitor">
      <header className="leitor-topo">
        <button type="button" onClick={onDetalhes}>
        Detalhes
        </button>
        <button type="button" onClick={handleVoltar} disabled={saindo} aria-label="Voltar para a estante">
          &lt;
        </button>
        <h2>{tituloDoLivro(book)}</h2>
        {doc && <span>{contador(doc.numPages)}</span>}
        {!ehCelular && (
          <button type="button" onClick={() => setModo(modo === 'livro' ? 'carta' : 'livro')}>
            {modo === 'livro' ? 'Modo Carta' : 'Modo Livro'}
          </button>
        )}
      </header>

      {!doc && <p className="carregando">Abrindo o livro…</p>}
      {doc && modoEfetivo === 'carta' && (
        <LetterMode doc={doc} page={page} onAnterior={anterior} onProxima={proxima} />
      )}
      {doc && modoEfetivo === 'livro' && (
        <BookMode doc={doc} page={page} onAnterior={anterior} onProxima={proxima} />
      )}
    </div>
  );
}
