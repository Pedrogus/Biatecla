// scripts/copy-pdfjs-assets.mjs
import { cpSync, rmSync } from 'node:fs';

const origem = 'node_modules/pdfjs-dist';
const destino = 'public/pdfjs';

rmSync(destino, { recursive: true, force: true });
for (const pasta of ['wasm', 'cmaps', 'standard_fonts', 'iccs']) {
  cpSync(`${origem}/${pasta}`, `${destino}/${pasta}`, { recursive: true });
}
console.log('pdfjs: arquivos copiados para public/pdfjs');