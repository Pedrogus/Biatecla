import { driveFetch } from './api';

export interface Book {
  id: string;
  name: string;
  description?: string;
  appProperties?: Record<string, string>;
}

interface BookList {
  files: Book[];
}

export async function listBooks(folderId: string): Promise<Book[]> {
  const params = new URLSearchParams({
    q: `'${folderId}' in parents and mimeType='application/pdf' and trashed=false`,
    fields: 'files(id,name,description,appProperties)',
    orderBy: 'name',
    pageSize: '100',
    spaces: 'drive',
  });
  
  const res = await driveFetch(`files?${params}`);
  const data = (await res.json()) as BookList;
  return data.files;
}

export function tituloDoLivro(book: Book): string {
  return book.name.replace(/\.pdf$/i, '');
}