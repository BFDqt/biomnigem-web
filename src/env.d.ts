/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_MOCK_API: string
  readonly VITE_DEV_MODE: string
  readonly VITE_LOG_LEVEL: string
  readonly VITE_ENABLE_THOUGHTS: string
  readonly VITE_ENABLE_EXPORT: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
