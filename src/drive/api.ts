import { getToken, getExpiresAt, avisarSessaoExpirada  } from '../auth/gis';


const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/';
const MAX_TENTATIVAS = 5;
const ESPERA_MAXIMA_MS = 32_000;
const MOTIVOS_DE_COTA = new Set(['rateLimitExceeded', 'userRateLimitExceeded']);


export class TokenExpiradoError extends Error {
  constructor() {
    super('Token expirado ou ausente');
    this.name = 'TokenExpiradoError';
  }
}

export class DriveError extends Error {
  readonly status: number;
  readonly reason?: string;

  constructor(status: number, reason?: string) {
    super(`O Drive respondeu ${status}${reason ? ` (${reason})` : ''}`);
    this.name = 'DriveError';
    this.status = status;
    this.reason = reason;
  }
}

interface DriveErrorBody {
  error?: { errors?: { reason?: string }[] };
}

function sessaoExpirou(): never {
  avisarSessaoExpirada();
  throw new TokenExpiradoError();
}

export async function driveFetch(path: string, init: RequestInit = {}): Promise<Response> {
  for (let tentativa = 0; ; tentativa++) {
    const token = getToken();
    if (!token || Date.now() >= getExpiresAt()) sessaoExpirou();


    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    const url = path.startsWith('https://') ? path : DRIVE_API_BASE + path;
    const res = await fetch(url, { ...init, headers });

    if (res.ok) return res;
    if (res.status === 401) sessaoExpirou();

    const reason = await readReason(res);
    const ehCota =
      res.status === 429 || (res.status === 403 && reason !== undefined && MOTIVOS_DE_COTA.has(reason));
    const ultimaTentativa = tentativa >= MAX_TENTATIVAS - 1;

    if (!ehCota || ultimaTentativa) throw new DriveError(res.status, reason);
    await sleep(esperaMs(tentativa));
  }
}

async function readReason(res: Response): Promise<string | undefined> {
  try {
    const body = (await res.json()) as DriveErrorBody;
    return body.error?.errors?.[0]?.reason;
  } catch {
    return undefined;
  }
}

function esperaMs(tentativa: number): number {
  const jitter = Math.random() * 1000;
  return Math.min(2 ** tentativa * 1000 + jitter, ESPERA_MAXIMA_MS);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}