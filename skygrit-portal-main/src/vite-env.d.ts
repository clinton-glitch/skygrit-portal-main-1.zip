/// <reference types="vite/client" />

/* Set in .env. Add new names to .env.example and to REQUIRED in vite.config.ts too. */
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_SUPPORT_EMAIL: string;
  readonly VITE_SUPPORT_PHONE: string;
  readonly VITE_SUPPORT_WHATSAPP: string;
  readonly VITE_SUPPORT_ADDRESS: string;
}
