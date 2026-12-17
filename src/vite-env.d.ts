/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_FAMILY_NAME?: string
  readonly VITE_MOM_NAME?: string
  readonly VITE_DAD_NAME?: string
  readonly VITE_DUE_DATE?: string
  readonly VITE_DUE_WINDOW?: string
  readonly VITE_ADMIN_PATH?: string
  readonly VITE_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
