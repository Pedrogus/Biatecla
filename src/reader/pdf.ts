// src/reader/pdf.ts
import {
  AbortException,
  getDocument,
  GlobalWorkerOptions,
  RenderingCancelledException,
  TextLayer,
  type PageViewport,
  type PDFDocumentProxy,
  type PDFPageProxy,
  type RenderTask,
} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { driveFetch } from '../drive/api';

GlobalWorkerOptions.workerSrc = workerUrl;

const PDFJS_BASE = `${import.meta.env.BASE_URL}pdfjs/`;

/** Renderização em andamento, camada de texto e número do último pedido, por canvas. */
const tarefas = new WeakMap<HTMLCanvasElement, RenderTask>();
const camadas = new WeakMap<HTMLDivElement, TextLayer>();
const pedidos = new WeakMap<HTMLCanvasElement, number>();

export interface Caixa {
  largura: number;
  altura: number;
}

/** Baixa os bytes do PDF direto do Drive, com o token. */
export async function downloadPdf(id: string): Promise<Uint8Array> {
  const res = await driveFetch(`files/${id}?alt=media`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Abre o PDF a partir dos bytes. Atenção: depois disso, `bytes` fica inutilizável. */
export function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  return getDocument({
    data: bytes,
    wasmUrl: `${PDFJS_BASE}wasm/`,
    cMapUrl: `${PDFJS_BASE}cmaps/`,
    standardFontDataUrl: `${PDFJS_BASE}standard_fonts/`,
    iccUrl: `${PDFJS_BASE}iccs/`,
  }).promise;
}

/**
 * Desenha a página `n` cabendo na caixa e, se houver `textoDiv`,
 * a camada de texto selecionável por cima (RF-30).
 * Devolve false se outro pedido mais novo passou na frente.
 */
export async function renderPage(
  doc: PDFDocumentProxy,
  n: number,
  canvas: HTMLCanvasElement,
  caixa: Caixa,
  textoDiv: HTMLDivElement | null = null,
): Promise<boolean> {
  const meuPedido = (pedidos.get(canvas) ?? 0) + 1;
  pedidos.set(canvas, meuPedido);
  const aindaVale = () => pedidos.get(canvas) === meuPedido;

  const page = await doc.getPage(n);
  try {
    if (!aindaVale()) return false;
    tarefas.get(canvas)?.cancel();

    const base = page.getViewport({ scale: 1 });
    const escala = Math.min(caixa.largura / base.width, caixa.altura / base.height);
    const viewport = page.getViewport({ scale: escala });
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const tarefa = page.render({
      canvas,
      viewport,
      transform: dpr === 1 ? undefined : [dpr, 0, 0, dpr, 0, 0],
    });
    tarefas.set(canvas, tarefa);
    await tarefa.promise;

    if (textoDiv && aindaVale()) await desenharTexto(page, viewport, textoDiv);
    return aindaVale();
  } catch (err) {
    if (err instanceof RenderingCancelledException || err instanceof AbortException) return false;
    throw err;
  } finally {
    page.cleanup();
  }
}

/** Coloca o texto da página, transparente, exatamente em cima da imagem. */
async function desenharTexto(
  page: PDFPageProxy,
  viewport: PageViewport,
  div: HTMLDivElement,
): Promise<void> {
  camadas.get(div)?.cancel();
  div.replaceChildren();
  div.style.setProperty('--total-scale-factor', String(viewport.scale));
  div.style.width = `${Math.floor(viewport.width)}px`;
  div.style.height = `${Math.floor(viewport.height)}px`;

  const camada = new TextLayer({
    textContentSource: page.streamTextContent(),
    container: div,
    viewport,
  });
  camadas.set(div, camada);
  await camada.render();
}