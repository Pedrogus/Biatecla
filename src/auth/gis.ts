// src/auth/gis.ts
const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
] as const;
const SCOPES = [...DRIVE_SCOPES, 'openid', 'email'].join(' ');

let token: string | null = null; // só em memória
let expiresAt = 0;
let client: google.accounts.oauth2.TokenClient | null = null;
let settle: ((r: SignInResult) => void) | null = null;

export type SignInResult = 'ok' | 'cancelado' | 'popup_bloqueado' | 'escopos_faltando' | 'erro';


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

export function getToken(): string | null {
  return token;
}

export function getExpiresAt(): number {
  return expiresAt;
}