// src/auth/gis.ts
const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
] as const;
const SCOPES = [...DRIVE_SCOPES, 'openid', 'email'].join(' ');
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const AVISO_ANTES_MS = 5 * 60_000; // avisa 5 min antes de vencer

export type SignInResult =
  | 'ok'
  | 'cancelado'
  | 'popup_bloqueado'
  | 'escopos_faltando'
  | 'acesso_restrito'
  | 'erro';

export type EstadoSessao = 'expirando' | 'expirada';
type Ouvinte = (estado: EstadoSessao) => void;

let token: string | null = null; // só em memória (RNF-02)
let expiresAt = 0;
let email: string | null = null; // só em memória, para o login_hint
let client: google.accounts.oauth2.TokenClient | null = null;
let settle: ((r: SignInResult) => void) | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];
const ouvintes = new Set<Ouvinte>();

/** Primeiro login: pode pedir conta e consentimento. */
export function signIn(): Promise<SignInResult> {
  return pedirToken();
}

/** "Continuar": tenta renovar sem perguntar conta nem consentimento (RNF-05). */
export function renovar(): Promise<SignInResult> {
  return pedirToken({ prompt: '', login_hint: email ?? undefined });
}

/** Avisa quem estiver ouvindo; devolve a função que cancela a inscrição. */
export function onSessao(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

/** Chamado pelo driveFetch num 401 ou com o token vencido. */
export function avisarSessaoExpirada(): void {
  token = null;
  avisar('expirada');
}

function avisar(estado: EstadoSessao): void {
  ouvintes.forEach((ouvinte) => ouvinte(estado));
}

function agendarAvisos(): void {
  timers.forEach((t) => clearTimeout(t));
  const agora = Date.now();
  timers = [
    setTimeout(() => avisar('expirando'), Math.max(expiresAt - AVISO_ANTES_MS - agora, 0)),
    setTimeout(avisarSessaoExpirada, Math.max(expiresAt - agora, 0)),
  ];
}

function pedirToken(
  override?: google.accounts.oauth2.OverridableTokenClientConfig,
): Promise<SignInResult> {
  client ??= google.accounts.oauth2.initTokenClient({
    client_id: import.meta.env.VITE_CLIENT_ID,
    scope: SCOPES,
    callback: (resp) => {
      if (resp.error) {
        settle?.('erro');
        return;
      }
      if (!google.accounts.oauth2.hasGrantedAllScopes(resp, ...DRIVE_SCOPES)) {
        settle?.('escopos_faltando');
        return;
      }
      void finishSignIn(resp.access_token, Number(resp.expires_in));
    },
    error_callback: (err) => {
      if (err.type === 'popup_closed') settle?.('cancelado');
      else if (err.type === 'popup_failed_to_open') settle?.('popup_bloqueado');
      else settle?.('erro');
    },
  });
  const result = new Promise<SignInResult>((resolve) => {
    settle = resolve;
  });
  client.requestAccessToken(override); // tem que rodar dentro do clique
  return result;
}

/** Só guarda o token se a conta for a autorizada (RF-02). */
async function finishSignIn(accessToken: string, expiresInSec: number): Promise<void> {
  try {
    const emailDaConta = await fetchEmail(accessToken);
    if (!(await isAllowedEmail(emailDaConta))) {
      google.accounts.oauth2.revoke(accessToken, () => undefined);
      settle?.('acesso_restrito');
      return;
    }
    token = accessToken;
    expiresAt = Date.now() + expiresInSec * 1000;
    email = emailDaConta;
    agendarAvisos();
    settle?.('ok');
  } catch {
    settle?.('erro');
  }
}

async function fetchEmail(accessToken: string): Promise<string> {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`userinfo respondeu ${res.status}`);
  const data = (await res.json()) as { email?: string };
  if (!data.email) throw new Error('userinfo sem e-mail');
  return data.email;
}

async function isAllowedEmail(emailDaConta: string): Promise<boolean> {
  const hash = await sha256Hex(emailDaConta.trim().toLowerCase());
  return hash === import.meta.env.VITE_ALLOWED_EMAIL_SHA256.trim().toLowerCase();
}

async function sha256Hex(text: string): Promise<string> {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getToken(): string | null {
  return token;
}

export function getExpiresAt(): number {
  return expiresAt;
}