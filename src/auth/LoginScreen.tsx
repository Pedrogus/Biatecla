import { SITE_NAME } from '../config';

interface LoginScreenProps {
  mensagem: string;
  onEntrar: () => void;
}

export function LoginScreen({ mensagem, onEntrar }: LoginScreenProps) {
  return (
    <main className="login">
      <h1>{SITE_NAME}</h1>
      <p>Uma biblioteca pessoal de ensaios em PDF, guardados no seu Google Drive.</p>
      <button type="button" onClick={onEntrar}>
        Entrar com Google
      </button>
      {mensagem && <p role="alert">{mensagem}</p>}
      <a href="/privacidade">Política de privacidade</a>
    </main>
  );
}