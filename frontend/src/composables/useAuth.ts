// useAuth.ts - Vue composable for Keycloak authentication with PKCE flow
import { reactive, ref } from 'vue';
import axios from 'axios';
import * as client from 'openid-client'; // OpenID Connect client for OAuth2/OIDC
import {jwtDecode} from "jwt-decode"; // Decode JWT to extract user info
import config from "@/config";


// Reactive auth state shared across all components
const state = reactive({
    accessToken: null,    // JWT access token from Keycloak
    refreshToken: null,   // Refresh token from Keycloak
    user: null,           // Decoded user info from JWT
    authenticated: false, // Is user logged in?
});
const error = ref<string | null>(null);
let codeChallenge: string;
let authConfig: client.Configuration; // Discovered OpenID configuration

export function useAuth() {

    // Initialize OpenID client - discovers Keycloak endpoints
    const init = async () => {
        try {
            const issuerUri = `${config.keycloak.baseUrl}/realms/${config.keycloak.realm}`;
            console.log('Initializing Keycloak with issuer:', issuerUri);
            // Fetches .well-known/openid-configuration from Keycloak
            authConfig = await client.discovery(
                new URL(issuerUri),
                config.keycloak.clientId!,
                undefined,
                undefined,
                { execute: [client.allowInsecureRequests] } // Allow HTTP for localhost
            );
            console.log('Keycloak initialized successfully');
        } catch (err) {
            console.error('Keycloak initialization error:', err);
            error.value = `Chyba při inicializaci Keycloak: ${err instanceof Error ? err.message : 'Neznámá chyba'}`;
            throw err;
        }
    }

    // Start login - redirects to Keycloak login page
    const login = async () => {
        try {
            // Ensure authConfig is initialized
            if (!authConfig) {
                await init();
            }

            /**
             * PKCE (Proof Key for Code Exchange):
             * 1. Generate random code_verifier, store in localStorage
             * 2. Create code_challenge = SHA256(code_verifier)
             * 3. Send code_challenge to Keycloak
             * 4. Later exchange code + code_verifier for tokens
             */
            localStorage.setItem('code_verifier', client.randomPKCECodeVerifier())
            codeChallenge = await client.calculatePKCECodeChallenge(localStorage.getItem('code_verifier')!)

            let parameters: Record<string, string> = {
                redirect_uri: config.keycloak.redirectUri, // Where to return after login
                code_challenge: codeChallenge,
                code_challenge_method: 'S256',
            }

            // State parameter prevents CSRF attacks
            localStorage.setItem('state', client.randomState())
            parameters.state = localStorage.getItem('state')!

            console.log('Redirecting to Keycloak with:', {
                redirect_uri: config.keycloak.redirectUri,
                clientId: config.keycloak.clientId,
                realm: config.keycloak.realm
            });

            let redirectTo: URL = client.buildAuthorizationUrl(authConfig, parameters)
            console.log('Redirect URL:', redirectTo.href);
            window.location.href = redirectTo.href; // Redirect to Keycloak
        } catch (err) {
            console.error('Login error:', err);
            error.value = `Chyba při přihlášení: ${err instanceof Error ? err.message : 'Neznámá chyba'}`;
        }
    };

    // Handle OAuth callback - exchange authorization code for tokens
    const handleCallback = async (callbackUrl: string) => {
        // URL contains ?code=xxx&state=yyy from Keycloak
        let tokens: client.TokenEndpointResponse = await client.authorizationCodeGrant(
            authConfig,
            new URL(callbackUrl),
            {
                pkceCodeVerifier: localStorage.getItem('code_verifier'), // Prove we started the flow
                expectedState: localStorage.getItem('state'),
            },
        )

        state.authenticated = true;
        state.accessToken = tokens.access_token;
        state.refreshToken = tokens.refresh_token || null;
        state.user = jwtDecode(tokens.access_token); // Extract user info from JWT
        
        // Clean up PKCE data
        localStorage.removeItem('code_verifier');
        localStorage.removeItem('state');
    };

    // Refresh access token using refresh token
    const refreshAccessToken = async () => {
        if (!state.refreshToken || !authConfig) {
            throw new Error('No refresh token available');
        }

        try {
            const tokens = await client.refreshTokenGrant(
                authConfig,
                state.refreshToken
            );

            state.accessToken = tokens.access_token;
            if (tokens.refresh_token) {
                state.refreshToken = tokens.refresh_token;
            }
            state.user = jwtDecode(tokens.access_token);
            return tokens.access_token;
        } catch (err) {
            // Refresh failed - user needs to login again
            state.authenticated = false;
            state.accessToken = null;
            state.refreshToken = null;
            state.user = null;
            throw err;
        }
    };

    // Make authenticated API request with Bearer token
    const authorizedRequest = async (endpoint: string, options = {}) => {
        if (!state.accessToken) {
            error.value = 'Not authenticated';
            throw new Error(error.value);
        }

        const response = await axios({
            url: `${endpoint}`,
            headers: {
                Authorization: `Bearer ${state.accessToken}`, // Backend validates this
            },
            ...options,
        });
        return response.data;
    };

    const getUsername = () => {
        return state.user?.['preferred_username']
    };

    const getUserRoles = () => {
        return state.user?.['resource_access']?.[config.keycloak.clientId]?.roles ?? []
    }

    return {
        state,
        error,
        init,
        login,
        handleCallback,
        refreshAccessToken,
        authorizedRequest,
        getUsername,
        getUserRoles
    };
}
