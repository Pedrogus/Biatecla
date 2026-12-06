import { getToken, getExpiresAt } from '../auth/gis';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/';

export class TokenExpiradoError extends Error {
  constructor() {
    super('Token expirado ou ausente');
    this.name = 'TokenExpiradoError';
  }
}

export class DriveError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`O Drive respondeu ${status}`);
    this.name = 'DriveError';
    this.status = status;
  }
}

export async function driveFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  if (!token || Date.now() >= getExpiresAt()) throw new TokenExpiradoError();

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(DRIVE_API_BASE + path, { ...init, headers });

  if (res.status === 401) throw new TokenExpiradoError();
  if (!res.ok) throw new DriveError(res.status);
  return res;
}