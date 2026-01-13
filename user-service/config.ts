import * as dotenv from 'dotenv';
dotenv.config();

export const Config = {
    port: parseInt(process.env.PORT || '3000', 10),
    mongo: {
        url: process.env.MONGO_URL || 'mongodb://localhost:27018/',
        dbName: process.env.NODE_ENV === 'test' 
            ? (process.env.MONGO_DB_NAME_TEST || 'user_service_test')
            : (process.env.MONGO_DB_NAME || 'user_service')
    },
    cors: {
        origin: process.env.CORS_ORIGIN || '*'
    },
    keycloak: {
        baseUrl: process.env.KEYCLOAK_BASE_URL || 'http://localhost:8080',
        realm: process.env.KEYCLOAK_REALM || 'meetpoint',
        clientId: process.env.KEYCLOAK_CLIENT_ID || 'user-service'
    }
}


