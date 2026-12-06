// src/auth/gis.ts
const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
] as const;
const SCOPES = [...DRIVE_SCOPES, 'openid', 'email'].join(' ');
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

export type SignInResult =
  | 'ok'
  | 'cancelado'
  | 'popup_bloqueado'
  | 'escopos_faltando'
  | 'acesso_restrito'
  | 'erro';

let token: string | null = null; // só em memória
let expiresAt = 0;
let client: google.accounts.oauth2.TokenClient | null = null;
let settle: ((r: SignInResult) => void) | null = null;

export function signIn(): Promise<SignInResult> {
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
    token = resp.access_token;
    expiresAt = Date.now() + Number(resp.expires_in) * 1000;
    settle?.('ok');
    },
     error_callback: (err) => {
        if (err.type === 'popup_closed') settle?.('cancelado');
         else if (err.type === 'popup_failed_to_open') settle?.('popup_bloqueado');
            else settle?.('erro');
},
  });
  const result = new Promise<SignInResult>((resolve) => { settle = resolve; }); // era <boolean>  
  client.requestAccessToken(); // tem que rodar dentro do clique
  return result;
}

async function finishSignIn(accessToken: string, expiresInSec: number): Promise<void> {
  try {
    const email = await fetchEmail(accessToken);
    if (!(await isAllowedEmail(email))) {
      google.accounts.oauth2.revoke(accessToken, () => undefined);
      settle?.('acesso_restrito');
      return;
    }
    token = accessToken;
    expiresAt = Date.now() + expiresInSec * 1000;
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

async function isAllowedEmail(email: string): Promise<boolean> {
  const hash = await sha256Hex(email.trim().toLowerCase());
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