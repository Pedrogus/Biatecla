import { useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { signIn, type SignInResult } from './auth/gis';
import { LoginScreen } from './auth/LoginScreen';
import { SITE_NAME } from './config';
import { ensureFolder } from './drive/folder';
import { TokenExpiradoError, DriveError } from './drive/api';
import { listBooks, type Book } from './drive/books';
import { loadPicker, openUpload, openLink } from './picker/picker';
import { downloadPdf, openPdf, renderPage } from './reader/pdf';
import { Shelf } from './shelf/Shelf';
import './App.css';

type Tela =
  | { tipo: 'login'; mensagem: string }
  | { tipo: 'carregando' }
  | { tipo: 'estante'; folderId: string };

const MENSAGENS_LOGIN: Record<Exclude<SignInResult, 'ok'>, string> = {
  cancelado: 'Login cancelado.',
  popup_bloqueado: 'O navegador bloqueou a janela. Libere os popups deste site.',
  escopos_faltando: 'Marque as duas permissões do Google Drive para usar a biblioteca.',
  acesso_restrito: 'Acesso restrito: esta biblioteca é de uma conta só.',
  erro: 'Algo deu errado no login. Tente de novo.',
};

const SESSAO_EXPIRADA = 'Sua sessão expirou. Entre de novo para continuar.';

function mensagemDeErro(err: unknown, acao: string): string {
  if (err instanceof DriveError) return `Erro do Drive ao ${acao}: ${err.status}`;
  return `Erro inesperado ao ${acao}.`;
}

function App() {
  const [tela, setTela] = useState<Tela>({ tipo: 'login', mensagem: '' });
  const [books, setBooks] = useState<Book[]>([]);
  const [aviso, setAviso] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);

  function tratarErro(err: unknown, acao: string) {
    if (err instanceof TokenExpiradoError) {
      setTela({ tipo: 'login', mensagem: SESSAO_EXPIRADA });
      return;
    }
    setAviso(mensagemDeErro(err, acao));
  }

  async function handleEntrar() {
    const r = await signIn();
    if (r !== 'ok') {
      setTela({ tipo: 'login', mensagem: MENSAGENS_LOGIN[r] });
      return;
    }
    setTela({ tipo: 'carregando' });
    try {
      const folderId = await ensureFolder();
      setBooks(await listBooks(folderId));
      setAviso('');
      setTela({ tipo: 'estante', folderId });
    } catch (err) {
      const mensagem =
        err instanceof TokenExpiradoError ? SESSAO_EXPIRADA : mensagemDeErro(err, 'abrir a biblioteca');
      setTela({ tipo: 'login', mensagem });
    }
  }

  async function atualizar(folderId: string) {
    try {
      setBooks(await listBooks(folderId));
      setAviso('');
    } catch (err) {
      tratarErro(err, 'atualizar');
    }
  }

  async function handleAdicionar(folderId: string) {
    try {
      await loadPicker();
      const ids = await openUpload(folderId);
      if (ids.length > 0) await atualizar(folderId);
    } catch (err) {
      tratarErro(err, 'enviar');
    }
  }

  async function handleVincular(folderId: string) {
    try {
      await loadPicker();
      const ids = await openLink(folderId);
      if (ids.length > 0) await atualizar(folderId);
    } catch (err) {
      tratarErro(err, 'vincular');
    }
  }

  async function handleAbrir(book: Book) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      await docRef.current?.loadingTask.destroy();
      const doc = await openPdf(await downloadPdf(book.id));
      docRef.current = doc;
      await renderPage(doc, 1, canvas);
      setAviso('');
    } catch (err) {
      tratarErro(err, 'abrir o livro');
    }
  }

  if (tela.tipo === 'login') {
    return <LoginScreen mensagem={tela.mensagem} onEntrar={handleEntrar} />;
  }

  if (tela.tipo === 'carregando') {
    return <p className="carregando">Abrindo a biblioteca…</p>;
  }

  const { folderId } = tela;

  return (
    <main>
      <header>
        <h1>{SITE_NAME}</h1>
        <div className="acoes">
          <button type="button" onClick={() => handleAdicionar(folderId)}>Adicionar livro</button>
          <button type="button" onClick={() => handleVincular(folderId)}>Vincular da pasta</button>
          <button type="button" onClick={() => atualizar(folderId)}>Atualizar</button>
        </div>
      </header>

      {aviso && <p role="alert">{aviso}</p>}

      <Shelf books={books} onAbrir={handleAbrir} />
      <canvas ref={canvasRef} style={{ maxWidth: '100%' }} />
    </main>
  );
}

export default App;