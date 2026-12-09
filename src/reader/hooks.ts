// src/reader/hooks.ts
import { useEffect, useState, type RefObject } from 'react';
import type { Caixa } from './pdf';

const CELULAR = '(max-width: 767px)';

/** Mede o elemento e acompanha mudanças de tamanho (janela, rotação do celular). */
export function useTamanho(ref: RefObject<HTMLElement | null>): Caixa | null {
  const [caixa, setCaixa] = useState<Caixa | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observador = new ResizeObserver(([entrada]) => {
      if (!entrada) return;
      const largura = Math.floor(entrada.contentRect.width);
      const altura = Math.floor(entrada.contentRect.height);
      setCaixa((atual) =>
        atual && atual.largura === largura && atual.altura === altura ? atual : { largura, altura },
      );
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, [ref]);

  return caixa;
}

/** true abaixo de 768 px; acompanha rotação e redimensionamento (RF-28). */
export function useCelular(): boolean {
  const [ehCelular, setEhCelular] = useState(() => window.matchMedia(CELULAR).matches);

  useEffect(() => {
    const consulta = window.matchMedia(CELULAR);
    const aoMudar = (e: MediaQueryListEvent) => setEhCelular(e.matches);
    consulta.addEventListener('change', aoMudar);
    return () => consulta.removeEventListener('change', aoMudar);
  }, []);

  return ehCelular;
}

/** Setas do teclado passam a página (RF-27). */
export function useSetas(onAnterior: () => void, onProxima: () => void): void {
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') onAnterior();
      else if (e.key === 'ArrowRight') onProxima();
    }
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onAnterior, onProxima]);
}