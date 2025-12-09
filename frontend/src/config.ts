// config.ts - Application configuration

export default {
    backendUrl: import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001',
    statusBackendUrl: import.meta.env.VITE_STATUS_BACKEND_URL || 'http://localhost:5003',

    // Keycloak OAuth2/OIDC configuration
    keycloak: {
        baseUrl: import.meta.env.VITE_KEYCLOAK_BASE_URL || 'http://localhost:8080',
        realm: import.meta.env.VITE_KEYCLOAK_REALM || 'meetpoint',
        clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'frontend',
        redirectUri: location.origin + '/login-callback',
    }
}
