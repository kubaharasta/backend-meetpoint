export const Config = {
    port: parseInt(process.env.PORT || '3000', 10),
    mongo: {
        url: process.env.MONGO_URL || 'mongodb://localhost:27018/',
        dbName: process.env.MONGO_DB_NAME || (process.env.NODE_ENV === 'test' ? 'chat-service' : 'chat_service')
    },
    keycloak: {
        baseUrl: process.env.KEYCLOAK_BASE_URL,
        issuerUrl: process.env.KEYCLOAK_ISSUER_URL || process.env.KEYCLOAK_BASE_URL,
        realm: process.env.KEYCLOAK_REALM,
        clientId: process.env.KEYCLOAK_CLIENT_ID,
    },
    cors: {
        origin: process.env.CORS_ORIGIN || '*'
    }
}

