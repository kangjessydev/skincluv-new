/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_APP_SURFACE?: 'all' | 'app' | 'admin'
  readonly VITE_MAIN_APP_URL?: string
  readonly VITE_ADMIN_APP_URL?: string
  readonly VITE_ENABLE_FACE_SCAN?: string
  readonly VITE_TURNSTILE_SITE_KEY?: string
  readonly VITE_APK_VERSION?: string
  readonly VITE_APK_SIZE?: string
  readonly VITE_SUPPORT_WHATSAPP_NUMBER?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
