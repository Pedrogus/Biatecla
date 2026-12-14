// src/reader/BookMode.tsx
import { useRef } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useSetas, useTamanho } from './hooks';
import { PageView } from './PageView';

interface BookModeProps {
  doc: PDFDocumentProxy;
  page: number; // a da esquerda
  onAnterior: () => void;
  onProxima: () => void;
}

/** RF-23: página atual à esquerda e a seguinte à direita, sem animação. */
export function BookMode({ doc, page, onAnterior, onProxima }: BookModeProps) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const caixa = useTamanho(caixaRef);
  useSetas(onAnterior, onProxima);

  const metade = caixa ? { largura: Math.floor(caixa.largura / 2), altura: caixa.altura } : null;
  const temDireita = page + 1 <= doc.numPages;
  const temProximoPar = page + 2 <= doc.numPages;

  return (
    <div ref={caixaRef} className="carta livro">
      {metade && (
        <>
          <PageView doc={doc} page={page} caixa={metade}>
            <button
              type="button"
              className="zona zona-esquerda"
              aria-label="Par anterior"
              onClick={onAnterior}
              disabled={page <= 1}
            />
          </PageView>

          {temDireita ? (
            <PageView doc={doc} page={page + 1} caixa={metade}>
              <button
                type="button"
                className="zona zona-direita"
                aria-label="Próximo par"
                onClick={onProxima}
                disabled={!temProximoPar}
              />
            </PageView>
          ) : (
            <div className="pagina-vazia" style={{ width: metade.largura }} />
          )}
        </>
      )}
    </div>
  );
}
