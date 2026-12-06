import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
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
  const textoRef = useRef<HTMLDivElement>(null);
  const [falhou, setFalhou] = useState(false);

  // desenha a página (imagem + texto) sempre que ela muda
  useEffect(() => {
    const caixa = caixaRef.current;
    const canvas = canvasRef.current;
    if (!caixa || !canvas) return;

    let ativo = true;
    setFalhou(false);
    renderPage(
      doc,
      page,
      canvas,
      { largura: caixa.clientWidth, altura: caixa.clientHeight },
      textoRef.current,
    ).catch(() => {
      if (ativo) setFalhou(true);
    });
    return () => {
      ativo = false;
    };
  }, [doc, page]);

  // setas do teclado (RF-27)
  useEffect(() => {
    function onTecla(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') onAnterior();
      else if (e.key === 'ArrowRight') onProxima();
    }
    window.addEventListener('keydown', onTecla);
    return () => window.removeEventListener('keydown', onTecla);
  }, [onAnterior, onProxima]);

  return (
    <div ref={caixaRef} className="carta">
      <div className="pagina">
        <canvas ref={canvasRef} />
        <div ref={textoRef} className="textLayer" />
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
      {falhou && <p role="alert">Não foi possível mostrar esta página.</p>}
    </div>
  );
}