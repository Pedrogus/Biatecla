import { useState } from 'react'
import { signIn, getExpiresAt, type SignInResult } from './auth/gis.ts'
import { ensureFolder } from './drive/folder';
import { TokenExpiradoError, DriveError } from './drive/api';
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'


const MENSAGENS: Record<Exclude<SignInResult, 'ok'>, string> = {
  cancelado: 'Login cancelado.',
  popup_bloqueado: 'O navegador bloqueou a janela. Libere os popups deste site.',
  escopos_faltando: 'Marque as duas permissões do Google Drive para usar a biblioteca.',
  erro: 'Algo deu errado no login. Tente de novo.',
};



function App() {

const [status, setStatus] = useState('');

async function handleLogin() {
  const r = await signIn();
  if (r === 'ok') {
    const minutos = Math.round((getExpiresAt() - Date.now()) / 60_000);
    setStatus(`Conectado, expira em ${minutos} min.`);
  } else {
    setStatus(MENSAGENS[r]);
  }
}

const [pasta, setPasta] = useState('');

async function handlePasta() {
  try {
    const id = await ensureFolder();
    setPasta(`Pasta pronta (ID ${id.slice(0, 6)}…)`);
  } catch (err) {
    if (err instanceof TokenExpiradoError) setPasta('Sessão expirada. Clique em Entrar com Google.');
    else if (err instanceof DriveError) setPasta(`Erro do Drive: ${err.status}`);
    else setPasta('Erro inesperado ao preparar a pasta.');
  }
}


  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>BiaTecla</h1>
          <p>
            Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
          </p>
        </div>
       <button type="button" onClick={handleLogin}>Entrar com Google</button>
        <p>{status}</p>

        <button type="button" onClick={handlePasta}>Preparar pasta</button>
        <p>{pasta}</p>
      </section>
    </>
  )
}

export default App
