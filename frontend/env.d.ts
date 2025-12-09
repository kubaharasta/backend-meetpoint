/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_BACKEND_URL: string
    readonly VITE_STATUS_BACKEND_URL: string
    readonly VITE_KEYCLOAK_BASE_URL: string
    readonly VITE_KEYCLOAK_REALM: string
    readonly VITE_KEYCLOAK_CLIENT_ID: string
    readonly BASE_URL: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
