export const Config = {
    port: parseInt(process.env.PORT || '3000', 10),
    mongo: {
        url: process.env.MONGO_URL || 'mongodb://localhost:27017/',
        dbName: process.env.NODE_ENV === 'test' 
            ? (process.env.MONGO_DB_NAME_TEST || 'group_service_test')
            : (process.env.MONGO_DB_NAME || 'group_service')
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