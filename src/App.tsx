// src/App.tsx
import { useRef, useState } from 'react';
import { signIn, getExpiresAt, type SignInResult } from './auth/gis';
import { ensureFolder } from './drive/folder';
import { TokenExpiradoError, DriveError, driveFetch } from './drive/api';
import { loadPicker, openUpload, openLink } from './picker/picker';
import { listBooks, type Book } from './drive/books';
import { downloadPdf, openPdf, renderPage } from './reader/pdf';
import heroImg from './assets/hero.png';
import reactLogo from './assets/react.svg';
import viteLogo from './assets/vite.svg';
import './App.css';
import type { PDFDocumentProxy } from 'pdfjs-dist';

const MENSAGENS: Record<Exclude<SignInResult, 'ok'>, string> = {
  cancelado: 'Login cancelado.',
  popup_bloqueado: 'O navegador bloqueou a janela. Libere os popups deste site.',
  escopos_faltando: 'Marque as duas permissões do Google Drive para usar a biblioteca.',
  erro: 'Algo deu errado no login. Tente de novo.',
  acesso_restrito: 'Acesso restrito: esta biblioteca é de uma conta só.',
};

function mensagemDeErro(err: unknown, acao: string): string {
  if (err instanceof TokenExpiradoError) return 'Sessão expirada. Clique em Entrar com Google.';
  if (err instanceof DriveError) return `Erro do Drive ao ${acao}: ${err.status}`;
  return `Erro inesperado ao ${acao}.`;
}

function App() {
  const [status, setStatus] = useState('');
  const [pasta, setPasta] = useState('');
  const [upload, setUpload] = useState('');
  const [vinculo, setVinculo] = useState('');
  const [lista, setLista] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [leitura, setLeitura] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);


  async function handleLogin() {
    const r = await signIn();
    if (r === 'ok') {
      const minutos = Math.round((getExpiresAt() - Date.now()) / 60_000);
      setStatus(`Conectado, expira em ${minutos} min.`);
    } else {
      setStatus(MENSAGENS[r]);
    }
  }

  async function handlePasta() {
    try {
      const id = await ensureFolder();
      setPasta(`Pasta pronta (ID ${id.slice(0, 6)}…)`);
    } catch (err) {
      setPasta(mensagemDeErro(err, 'preparar a pasta'));
    }
  }

  async function handleListar() {
    try {
      const folderId = await ensureFolder();
      const result = await listBooks(folderId);
      setBooks(result);
      setLista(`${result.length} livro(s) na pasta.`);
    } catch (err) {
      setLista(mensagemDeErro(err, 'listar'));
    }
  }

  async function handleUpload() {
    try {
      const folderId = await ensureFolder();
      await loadPicker();
      const ids = await openUpload(folderId);
      if (ids.length === 0) {
        setUpload('Envio cancelado.');
        return;
      }
      const res = await driveFetch(`files/${ids[0]}?fields=name,parents`);
      const file = (await res.json()) as { name: string; parents?: string[] };
      const naPasta = file.parents?.includes(folderId) ? 'sim' : 'não';
      setUpload(`Autorizado: ${file.name} (na pasta: ${naPasta})`);
      await handleListar();
    } catch (err) {
      setUpload(mensagemDeErro(err, 'enviar'));
    }
  }

  async function handleVincular() {
    try {
      const folderId = await ensureFolder();
      await loadPicker();
      const ids = await openLink(folderId);
      if (ids.length === 0) {
        setVinculo('Vínculo cancelado.');
        return;
      }
      setVinculo(`${ids.length} livro(s) vinculado(s).`);
      await handleListar();
    } catch (err) {
      setVinculo(mensagemDeErro(err, 'vincular'));
    }
  }

  async function handleAbrir(book: Book) {
    const canvas = canvasRef.current;
    if(!canvas) return;
    try {
      setLeitura(`Abrindo ${book.name}...`);
      await docRef.current?.loadingTask.destroy();
      const bytes = await downloadPdf(book.id);
      const doc = await openPdf(bytes);
      docRef.current = doc;
      await renderPage(doc, 1, canvas);
      setLeitura(`${book.name}: ${doc.numPages} página(s).`)
    } catch (err) {
      setLeitura(mensagemDeErro(err, 'abrir o livro'));
    }
  } 

  return (
    <section id="center">
      <div className="hero">
        <img src={heroImg} className="base" width="170" height="179" alt="" />
        <img src={reactLogo} className="framework" alt="React logo" />
        <img src={viteLogo} className="vite" alt="Vite logo" />
      </div>
      <h1>BiaTecla</h1>

      <button type="button" onClick={handleLogin}>Entrar com Google</button>
      <p>{status}</p>

      <button type="button" onClick={handlePasta}>Preparar pasta</button>
      <p>{pasta}</p>

      <button type="button" onClick={handleUpload}>Adicionar livro</button>
      <p>{upload}</p>

      <button type="button" onClick={handleVincular}>Vincular da pasta</button>
      <p>{vinculo}</p>

      <button type="button" onClick={handleListar}>Listar livros</button>
      <p>{lista}</p>
      <ul>
        {books.map((book) => (
          <li key={book.id}>
            <button type="button" onClick={() => handleAbrir(book)}>
              {book.name}
            </button>
          </li>
        ))}
      </ul>

      <p>{leitura}</p>
      <canvas ref={canvasRef} style={{ maxWidth: '100%' }} />
    </section>
  );
}

export default App;