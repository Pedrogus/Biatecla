// src/reader/PageView.tsx
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
import { renderPage, type Caixa } from './pdf';

interface PageViewProps {
  doc: PDFDocumentProxy;
  page: number;
  caixa: Caixa;
  children?: ReactNode; // as faixas de clique
}

export function PageView({ doc, page, caixa, children }: PageViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textoRef = useRef<HTMLDivElement>(null);
  const [falhou, setFalhou] = useState(false);
  const { largura, altura } = caixa;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ativo = true;
    setFalhou(false);
    renderPage(doc, page, canvas, { largura, altura }, textoRef.current).catch(() => {
      if (ativo) setFalhou(true);
    });
    return () => {
      ativo = false;
    };
  }, [doc, page, largura, altura]);

  return (
    <div className="pagina">
      <canvas ref={canvasRef} />
      <div ref={textoRef} className="textLayer" />
      {children}
      {falhou && (
        <p role="alert" className="pagina-erro">
          Não foi possível mostrar esta página.
        </p>
      )}
    </div>
  );
}