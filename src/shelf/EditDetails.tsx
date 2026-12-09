// src/shelf/EditDetails.tsx
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TokenExpiradoError } from '../drive/api';
import { tituloDoLivro, type Book } from '../drive/books';
import { lerData, salvarMetadados } from '../drive/metadata';

interface EditDetailsProps {
  book: Book;
  onSalvo: (book: Book) => void;
  onFechar: () => void;
}

export function EditDetails({ book, onSalvo, onFechar }: EditDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState(lerData(book) ?? '');
  const [resumo, setResumo] = useState(book.description ?? '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro('');
    try {
      const novo = await salvarMetadados(book.id, {
        d: data || null,
        description: resumo.trim(),
      });
      onSalvo(novo);
    } catch (err) {
      setErro(
        err instanceof TokenExpiradoError
          ? 'Sua sessão expirou. Cancele e entre de novo.'
          : 'Não foi possível salvar. Tente de novo.',
      );
      setSalvando(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="detalhes" onClose={onFechar}>
      <form onSubmit={salvar}>
        <h2>{tituloDoLivro(book)}</h2>

        <label>
          Data de criação
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </label>

        <label>
          Resumo
          <textarea rows={8} value={resumo} onChange={(e) => setResumo(e.target.value)} />
        </label>

        {erro && <p role="alert">{erro}</p>}

        <div className="detalhes-acoes">
          <button type="button" onClick={() => dialogRef.current?.close()}>
            Cancelar
          </button>
          <button type="submit" className="botao-principal" disabled={salvando}>

            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </dialog>
  );
}