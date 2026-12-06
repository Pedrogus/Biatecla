import { FOLDER_NAME } from '../config';
import { driveFetch } from './api';


const FOLDER_MIME = 'application/vnd.google-apps.folder';

interface FileList {
  files: { id: string }[];
}

interface CreatedFile {
  id: string;
}

/** Acha a pasta do app ou cria, e devolve o ID. */
export async function ensureFolder(): Promise<string> {
  const existing = await findFolder();
  return existing ?? createFolder();
}

async function findFolder(): Promise<string | null> {
  const params = new URLSearchParams({
    q: `name='${FOLDER_NAME}' and mimeType='${FOLDER_MIME}' and trashed=false`,
    fields: 'files(id)',
    spaces: 'drive',
  });
  const res = await driveFetch(`files?${params}`);
  const data = (await res.json()) as FileList;
  return data.files[0]?.id ?? null;
}

async function createFolder(): Promise<string> {
  const res = await driveFetch('files?fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME }),
  });
  const data = (await res.json()) as CreatedFile;
  return data.id;
}