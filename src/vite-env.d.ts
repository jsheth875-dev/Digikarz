/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SLIQ_SDK_URL?: string;
  readonly VITE_SLIQ_ENV?: string;
  readonly VITE_SLIQ_SOURCE_NAME?: string;
  readonly VITE_SLIQ_JOURNEYS?: string;
  readonly VITE_SLIQ_BRANDING_LOGO?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
