// src/shelf/DepotBox.tsx
interface DepotBoxProps {
  folderId: string;
  onAdicionar: () => void;
  onVincular: () => void;
  onAtualizar: () => void;
}

/** RF-07: adicionar, vincular, atualizar e o link para a pasta no Drive. */
export function DepotBox({ folderId, onAdicionar, onVincular, onAtualizar }: DepotBoxProps) {
  return (
    <section className="quadro deposito" aria-labelledby="titulo-deposito">
      <h2 id="titulo-deposito">Depósito de livros</h2>
      <div className="deposito-acoes">
        <button type="button" className="botao-principal" onClick={onAdicionar}>
          Adicionar livro
        </button>
        <button type="button" onClick={onVincular}>
          Vincular da pasta
        </button>
        <button type="button" onClick={onAtualizar}>
          Atualizar
        </button>
      </div>
      <a
        className="deposito-link"
        href={`https://drive.google.com/drive/folders/${folderId}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir a pasta no Google Drive ↗
      </a>
    </section>
  );
}