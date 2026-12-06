import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { renderPage } from './pdf';

interface LetterModeProps {
  doc: PDFDocumentProxy;
  page: number;
  onAnterior: () => void;
  onProxima: () => void;
}

export function LetterMode({ doc, page, onAnterior, onProxima }: LetterModeProps) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    const caixa = caixaRef.current;
    const canvas = canvasRef.current;
    if (!caixa || !canvas) return;

    let ativo = true;
    setFalhou(false);
    renderPage(doc, page, canvas, { largura: caixa.clientWidth, altura: caixa.clientHeight }).catch(
      () => {
        if (ativo) setFalhou(true);
      },
    );
    return () => {
      ativo = false;
    };
  }, [doc, page]);

  return (
    <div ref={caixaRef} className="carta">
      <canvas ref={canvasRef} />
      {falhou && <p role="alert">Não foi possível mostrar esta página.</p>}
      <button
        type="button"
        className="zona zona-esquerda"
        aria-label="Página anterior"
        onClick={onAnterior}
        disabled={page <= 1}
      />
      <button
        type="button"
        className="zona zona-direita"
        aria-label="Próxima página"
        onClick={onProxima}
        disabled={page >= doc.numPages}
      />
    </div>
  );
}