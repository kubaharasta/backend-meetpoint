import * as dotenv from 'dotenv';
dotenv.config();

export const Config = {
    port: parseInt(process.env.PORT || '3000', 10),
    cors: {
        origin: process.env.CORS_ORIGIN || '*'
    },
    keycloak: {
        baseUrl: process.env.KEYCLOAK_URL || 'http://localhost:8080',
        realm: process.env.KEYCLOAK_REALM || 'meetpoint',
        clientId: process.env.KEYCLOAK_CLIENT_ID || 'auth-service',
        clientSecret: process.env.KEYCLOAK_CLIENT_SECRET || '',
        adminClientId: process.env.KEYCLOAK_ADMIN_CLIENT_ID || 'admin-cli',
        adminClientSecret: process.env.KEYCLOAK_ADMIN_CLIENT_SECRET || ''
    }
}


