import { useState } from 'react';
import { signIn, type SignInResult } from './auth/gis';
import { LoginScreen } from './auth/LoginScreen';
import { SITE_NAME } from './config';
import { ensureFolder } from './drive/folder';
import { TokenExpiradoError, DriveError } from './drive/api';
import { listBooks, type Book } from './drive/books';
import { loadPicker, openUpload, openLink } from './picker/picker';
import { carregarProgresso, lerLocal, type Progresso } from './drive/progress';
import { ProgressBox } from './shelf/ProgressBox';
import { ultimoLido } from './shelf/progressMath';
import { Reader } from './reader/Reader';
import { Shelf } from './shelf/Shelf';
import './App.css';

type Tela =
  | { tipo: 'login'; mensagem: string }
  | { tipo: 'carregando' }
  | { tipo: 'estante'; folderId: string }
  | { tipo: 'leitor'; folderId: string; book: Book };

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
  const [progresso, setProgresso] = useState<Progresso>({});
  const [aviso, setAviso] = useState('');

  /** Token vencido volta para o login; os outros erros viram aviso na estante. */
  function tratarErro(err: unknown, acao: string, folderId: string) {
    if (err instanceof TokenExpiradoError) {
      setTela({ tipo: 'login', mensagem: SESSAO_EXPIRADA });
      return;
    }
    setAviso(mensagemDeErro(err, acao));
    setTela({ tipo: 'estante', folderId });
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
      try {
      setProgresso(await carregarProgresso());
      } catch {
       setProgresso(lerLocal()); // sem o Drive, ao menos o deste aparelho
    }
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
      tratarErro(err, 'atualizar', folderId);
    }
  }

  async function handleAdicionar(folderId: string) {
    try {
      await loadPicker();
      const ids = await openUpload(folderId);
      if (ids.length > 0) await atualizar(folderId);
    } catch (err) {
      tratarErro(err, 'enviar', folderId);
    }
  }

  async function handleVincular(folderId: string) {
    try {
      await loadPicker();
      const ids = await openLink(folderId);
      if (ids.length > 0) await atualizar(folderId);
    } catch (err) {
      tratarErro(err, 'vincular', folderId);
    }
  }

  if (tela.tipo === 'login') {
    return <LoginScreen mensagem={tela.mensagem} onEntrar={handleEntrar} />;
  }

  if (tela.tipo === 'carregando') {
    return <p className="carregando">Abrindo a biblioteca…</p>;
  }

  if (tela.tipo === 'leitor') {
    const { folderId, book } = tela;
    return (
      <Reader
        book={book}
        paginaInicial={progresso[book.id]?.page ?? 1}
        onVoltar={() => {
        setProgresso(lerLocal());
        setTela({ tipo: 'estante', folderId });
        }}
        onErro={(err) => tratarErro(err, 'abrir o livro', folderId)}
      />
    );
  }

  function abrirLivro(book: Book) {
  setAviso('');
  setTela({ tipo: 'leitor', folderId, book });
}

  const { folderId } = tela;
  const ultimo = ultimoLido(progresso, books);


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

      {ultimo && <ProgressBox book={ultimo.book} marca={ultimo.marca} onAbrir={abrirLivro} />}

      <Shelf books={books} onAbrir={abrirLivro} />

      <Shelf
        books={books}
        onAbrir={(book) => {
          setAviso('');
          setTela({ tipo: 'leitor', folderId, book });
        }}
      />
    </main>
  );
}

export default App;