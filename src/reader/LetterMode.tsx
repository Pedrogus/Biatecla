// src/reader/LetterMode.tsx
import { useRef } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useSetas, useTamanho } from './hooks';
import { PageView } from './Pageview';

interface LetterModeProps {
  doc: PDFDocumentProxy;
  page: number;
  onAnterior: () => void;
  onProxima: () => void;
}

export function LetterMode({ doc, page, onAnterior, onProxima }: LetterModeProps) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const caixa = useTamanho(caixaRef);
  useSetas(onAnterior, onProxima);

  return (
    <div ref={caixaRef} className="carta">
      {caixa && (
        <PageView doc={doc} page={page} caixa={caixa}>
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
        </PageView>
      )}
    </div>
  );
}