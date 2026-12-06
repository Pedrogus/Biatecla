import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { driveFetch } from "../drive/api";

GlobalWorkerOptions.workerSrc = workerUrl;


export async function downloadPdf(id: string): Promise<Uint8Array> {
   const res = await driveFetch(`files/${id}?alt=media`);
   return new Uint8Array(await res.arrayBuffer()); 
}


export function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
    return getDocument({ data: bytes }).promise;
}

export async function renderPage(
    doc: PDFDocumentProxy,
    n: number,
    canvas: HTMLCanvasElement,
    scale = 1.5,
): Promise<void> {
    const page = await doc.getPage(n);
    try {
        const viewport = page.getViewport({scale});
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport }).promise;
    } finally {
        page.cleanup()
    }
}