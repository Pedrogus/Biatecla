import {
  getDocument,
  GlobalWorkerOptions,
  RenderingCancelledException,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { driveFetch } from '../drive/api';

GlobalWorkerOptions.workerSrc = workerUrl;

const PDFJS_BASE = `${import.meta.env.BASE_URL}pdfjs/`;

const tarefas = new WeakMap<HTMLCanvasElement, RenderTask>();
const pedidos = new WeakMap<HTMLCanvasElement, number>();

export interface Caixa {
  largura: number;
  altura: number;
}


export async function downloadPdf(id: string): Promise<Uint8Array> {
   const res = await driveFetch(`files/${id}?alt=media`);
   return new Uint8Array(await res.arrayBuffer()); 
}


export function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  return getDocument({
    data: bytes,
    wasmUrl: `${PDFJS_BASE}wasm/`,
    cMapUrl: `${PDFJS_BASE}cmaps/`,
    standardFontDataUrl: `${PDFJS_BASE}standard_fonts/`,
    iccUrl: `${PDFJS_BASE}iccs/`,
  }).promise;
}

export async function renderPage(
  doc: PDFDocumentProxy,
  n: number,
  canvas: HTMLCanvasElement,
  caixa: Caixa,
): Promise<boolean> {
  const meuPedido = (pedidos.get(canvas) ?? 0) + 1;
  pedidos.set(canvas, meuPedido);

  const page = await doc.getPage(n);
  try {
    if (pedidos.get(canvas) !== meuPedido) return false; // chegou um clique mais novo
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
    return true;
  } catch (err) {
    if (err instanceof RenderingCancelledException) return false;
    throw err;
  } finally {
    page.cleanup();
  }
}