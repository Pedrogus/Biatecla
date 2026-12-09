// src/auth/LoginScreen.tsx
import { SITE_NAME } from '../config';

interface LoginScreenProps {
  mensagem: string;
  onEntrar: () => void;
}

export function LoginScreen({ mensagem, onEntrar }: LoginScreenProps) {
  return (
    <main className="login">
      <div className="login-cartao">
        <h1>{SITE_NAME}</h1>
        <p>Uma biblioteca pessoal de ensaios em PDF, guardados no seu Google Drive.</p>
        <button type="button" className="botao-principal" onClick={onEntrar}>
          Entrar com Google
        </button>
        {mensagem && (
          <p role="alert" className="aviso">
            {mensagem}
          </p>
        )}
        <a className="login-rodape" href="/privacidade/">
          Política de privacidade
        </a>
      </div>
    </main>
  );
}