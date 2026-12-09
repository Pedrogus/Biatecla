// src/App.tsx
import { useEffect, useState } from 'react';
import { signIn, renovar, onSessao, type EstadoSessao, type SignInResult } from './auth/gis';
import { LoginScreen } from './auth/LoginScreen';
import { SITE_NAME } from './config';
import { ensureFolder } from './drive/folder';
import { TokenExpiradoError, DriveError } from './drive/api';
import { listBooks, type Book } from './drive/books';
import { hojeEmSaoPaulo, salvarMetadados } from './drive/metadata';
import { carregarProgresso, gravarAgora, lerLocal, type Progresso } from './drive/progress';
import { loadPicker, openUpload, openLink } from './picker/picker';
import { Reader } from './reader/Reader';
import { filtrarLivros, ordenarLivros, type Ordem } from './search/search';
import { EditDetails } from './shelf/EditDetails';
import { ProgressBox } from './shelf/ProgressBox';
import { ultimoLido } from './shelf/progressMath';
import { Shelf } from './shelf/Shelf';
import { DepotBox } from './shelf/DepotBox';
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
  const [editando, setEditando] = useState<Book | null>(null);
  const [termo, setTermo] = useState('');
  const [ordem, setOrdem] = useState<Ordem>('recentes');
  const [sessao, setSessao] = useState<EstadoSessao | null>(null);
  const [falhaRenovar, setFalhaRenovar] = useState('');

  // ouve "vai expirar" e "expirou" vindos do gis.ts e do driveFetch (RNF-05)
  useEffect(() => onSessao(setSessao), []);

  /** Token vencido fica com a barra "Continuar"; os outros erros viram aviso na estante. */
  function tratarErro(err: unknown, acao: string, folderId: string) {
    if (err instanceof TokenExpiradoError) return;
    setAviso(mensagemDeErro(err, acao));
    setTela({ tipo: 'estante', folderId });
  }

  async function handleContinuar() {
    const r = await renovar();
    if (r === 'ok') {
      setSessao(null);
      setFalhaRenovar('');
      gravarAgora().catch(() => undefined); // sobe o progresso que ficou pendente
      return;
    }
    if (r === 'acesso_restrito') {
      setSessao(null);
      setTela({ tipo: 'login', mensagem: MENSAGENS_LOGIN.acesso_restrito });
      return;
    }
    setFalhaRenovar(MENSAGENS_LOGIN[r]);
  }

  /** Troca o livro na lista e, se ele estiver aberto, no leitor também. */
  function livroAtualizado(novo: Book) {
    setBooks((lista) => lista.map((b) => (b.id === novo.id ? novo : b)));
    setTela((t) => (t.tipo === 'leitor' && t.book.id === novo.id ? { ...t, book: novo } : t));
    setEditando(null);
  }

  async function handleEntrar() {
    const r = await signIn();
    if (r !== 'ok') {
      setTela({ tipo: 'login', mensagem: MENSAGENS_LOGIN[r] });
      return;
    }
    setTela({ tipo: 'carregando' });
    setSessao(null);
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
      if (ids.length === 0) return;

      const hoje = hojeEmSaoPaulo(); // opção 1: a data do envio, editável depois
      const salvos = await Promise.all(ids.map((id) => salvarMetadados(id, { d: hoje })));
      await atualizar(folderId);
      setEditando(salvos[0] ?? null); // abre o formulário para o resumo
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

  const formulario = editando && (
    <EditDetails book={editando} onSalvo={livroAtualizado} onFechar={() => setEditando(null)} />
  );

  const barraSessao = sessao && (
    <div className="sessao" role="alert">
      <span>
        {sessao === 'expirando' ? 'Sua sessão vai expirar em breve.' : 'Sua sessão expirou.'}
        {falhaRenovar && ` ${falhaRenovar}`}
      </span>
      <button type="button" onClick={handleContinuar}>
        Continuar
      </button>
    </div>
  );

  if (tela.tipo === 'login') {
    return <LoginScreen mensagem={tela.mensagem} onEntrar={handleEntrar} />;
  }

  if (tela.tipo === 'carregando') {
    return <p className="carregando">Abrindo a biblioteca…</p>;
  }

  if (tela.tipo === 'leitor') {
    const { folderId, book } = tela;
    return (
      <>
        {barraSessao}
        <Reader
          book={book}
          paginaInicial={progresso[book.id]?.page ?? 1}
          onVoltar={() => {
            setProgresso(lerLocal());
            setTela({ tipo: 'estante', folderId });
          }}
          onErro={(err) => tratarErro(err, 'abrir o livro', folderId)}
          onDetalhes={() => setEditando(book)}
        />
        {formulario}
      </>
    );
  }

  const { folderId } = tela;
  const ultimo = ultimoLido(progresso, books);
  const visiveis = ordenarLivros(filtrarLivros(books, termo), ordem);
  const semResultado = books.length > 0 && visiveis.length === 0;

  function abrirLivro(book: Book) {
    setAviso('');
    setTela({ tipo: 'leitor', folderId, book });
  }

  return (
    <main className="biblioteca">
    {barraSessao}

    <header className="topo">
      <h1>{SITE_NAME}</h1>
    </header>

    {aviso && (
      <p role="alert" className="aviso">
        {aviso}
      </p>
    )}

    <div className="busca">
      <label className="busca-campo">
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          aria-label="Buscar por título, tag ou data (dd/mm/aaaa)"
          placeholder="Título, tag ou dd/mm/aaaa"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
        />
      </label>
      <select aria-label="Ordenar" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)}>
        <option value="recentes">Mais recentes</option>
        <option value="az">A a Z</option>
      </select>
    </div>

    {semResultado ? (
      <p className="sem-resultado">Nenhum livro encontrado para "{termo}".</p>
    ) : (
      <Shelf books={visiveis} onAbrir={abrirLivro} />
    )}

    <section className="quadros">
      <DepotBox
        folderId={folderId}
        onAdicionar={() => handleAdicionar(folderId)}
        onVincular={() => handleVincular(folderId)}
        onAtualizar={() => atualizar(folderId)}
      />
      {ultimo ? (
        <ProgressBox book={ultimo.book} marca={ultimo.marca} onAbrir={abrirLivro} />
      ) : (
        <div className="quadro quadro-vazio">Nenhuma leitura em andamento ainda.</div>
      )}
    </section>

    {formulario}
  </main>
  );
}

export default App;