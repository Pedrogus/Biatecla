// src/env.d.ts
/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_CLIENT_ID: string;
  readonly VITE_API_KEY: string;
  readonly VITE_APP_ID: string;
  readonly VITE_ALLOWED_EMAIL_SHA256: string;
}