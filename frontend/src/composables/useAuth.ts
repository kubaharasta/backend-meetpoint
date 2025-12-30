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
    idToken: null,        // ID token from Keycloak (needed for logout)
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
                scope: 'openid profile email', // Request openid scope to get id_token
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

    // Save tokens to localStorage for persistence across page refreshes
    const saveTokensToStorage = (tokens: { access_token: string; refresh_token?: string | null; id_token?: string | null }) => {
        if (tokens.access_token) {
            localStorage.setItem('access_token', tokens.access_token);
        }
        if (tokens.refresh_token) {
            localStorage.setItem('refresh_token', tokens.refresh_token);
        }
        if (tokens.id_token) {
            localStorage.setItem('id_token', tokens.id_token);
        }
    };

    // Clear tokens from localStorage
    const clearTokensFromStorage = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('id_token');
    };

    // Check if token is expired
    const isTokenExpired = (token: string): boolean => {
        try {
            const decoded = jwtDecode(token) as { exp?: number };
            if (!decoded.exp) return true;
            // Check if token expires in less than 60 seconds (buffer)
            return decoded.exp * 1000 < Date.now() + 60000;
        } catch {
            return true;
        }
    };

    // Restore session from localStorage on page refresh
    const restoreSession = async () => {
        try {
            const storedAccessToken = localStorage.getItem('access_token');
            const storedRefreshToken = localStorage.getItem('refresh_token');
            const storedIdToken = localStorage.getItem('id_token');

            if (!storedAccessToken) {
                // No stored tokens, user is not logged in
                return;
            }

            // Ensure authConfig is initialized
            if (!authConfig) {
                await init();
            }

            // Check if access token is still valid
            if (!isTokenExpired(storedAccessToken)) {
                // Token is valid, restore state
                state.authenticated = true;
                state.accessToken = storedAccessToken;
                state.refreshToken = storedRefreshToken;
                state.idToken = storedIdToken;
                state.user = jwtDecode(storedAccessToken);
                return;
            }

            // Access token expired, try to refresh
            if (storedRefreshToken) {
                try {
                    const tokens = await client.refreshTokenGrant(
                        authConfig,
                        storedRefreshToken
                    );

                    state.authenticated = true;
                    state.accessToken = tokens.access_token;
                    state.refreshToken = tokens.refresh_token || storedRefreshToken;
                    state.idToken = tokens.id_token || storedIdToken;
                    state.user = jwtDecode(tokens.access_token);

                    // Save refreshed tokens
                    saveTokensToStorage({
                        access_token: tokens.access_token,
                        refresh_token: tokens.refresh_token || storedRefreshToken,
                        id_token: tokens.id_token || storedIdToken
                    });
                } catch (err) {
                    // Refresh failed, clear everything
                    console.error('Failed to refresh token:', err);
                    clearTokensFromStorage();
                    state.authenticated = false;
                    state.accessToken = null;
                    state.refreshToken = null;
                    state.idToken = null;
                    state.user = null;
                }
            } else {
                // No refresh token, clear everything
                clearTokensFromStorage();
                state.authenticated = false;
                state.accessToken = null;
                state.refreshToken = null;
                state.idToken = null;
                state.user = null;
            }
        } catch (err) {
            console.error('Failed to restore session:', err);
            clearTokensFromStorage();
            state.authenticated = false;
            state.accessToken = null;
            state.refreshToken = null;
            state.idToken = null;
            state.user = null;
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
        state.idToken = tokens.id_token || null; // Store ID token for logout
        
        // Save tokens to localStorage for persistence
        saveTokensToStorage({
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || null,
            id_token: tokens.id_token || null
        });
        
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
            if (tokens.id_token) {
                state.idToken = tokens.id_token;
            }
            state.user = jwtDecode(tokens.access_token);

            // Save refreshed tokens to localStorage
            saveTokensToStorage({
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token || state.refreshToken,
                id_token: tokens.id_token || state.idToken
            });

            return tokens.access_token;
        } catch (err) {
            // Refresh failed - user needs to login again
            state.authenticated = false;
            state.accessToken = null;
            state.refreshToken = null;
            state.idToken = null;
            state.user = null;
            clearTokensFromStorage();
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

    const getUserId = () => {
        return state.user?.['sub'] || null;
    };

    const getUserEmail = () => {
        return state.user?.['email'] || null;
    };

    const getUserName = () => {
        return state.user?.['name'] || null;
    };

    const getUserRoles = () => {
        return state.user?.['resource_access']?.[config.keycloak.clientId]?.roles ?? []
    }

    // Get Keycloak Account Console URL for user profile management
    const getAccountConsoleUrl = () => {
        if (!state.accessToken) return null;
        // Keycloak Account Console URL with redirect back to app
        const accountUrl = `${config.keycloak.baseUrl}/realms/${config.keycloak.realm}/account`;
        const redirectUri = encodeURIComponent(window.location.origin);
        return `${accountUrl}?referrer=${config.keycloak.clientId}&referrer_uri=${redirectUri}`;
    }

    // Logout - clear local state and redirect to Keycloak logout
    const logout = async () => {
        // Ensure authConfig is initialized
        if (!authConfig) {
            try {
                await init();
            } catch (err) {
                console.error('Failed to initialize Keycloak for logout:', err);
                // If init fails, just clear local state and redirect to home
                state.authenticated = false;
                state.accessToken = null;
                state.refreshToken = null;
                state.user = null;
                localStorage.removeItem('code_verifier');
                localStorage.removeItem('state');
                window.location.href = '/';
                return;
            }
        }

        // Construct Keycloak logout URL
        // This will clear the Keycloak session and redirect back to home
        const logoutUrl = new URL(`${config.keycloak.baseUrl}/realms/${config.keycloak.realm}/protocol/openid-connect/logout`);
        
        // Keycloak requires id_token_hint for logout
        // Try to get id_token from state, localStorage, or use access_token as last resort
        let idTokenHint = state.idToken || localStorage.getItem('id_token') || state.accessToken;
        
        if (idTokenHint) {
            logoutUrl.searchParams.set('id_token_hint', idTokenHint);
            console.log('Using id_token_hint for logout');
        } else {
            console.warn('No id_token available for logout');
        }
        
        // Use post_logout_redirect_uri for proper redirect after logout
        logoutUrl.searchParams.set('post_logout_redirect_uri', window.location.origin + '/');
        
        console.log('Logout URL:', logoutUrl.href);
        
        // Clear local state and storage before redirect
        state.authenticated = false;
        state.accessToken = null;
        state.refreshToken = null;
        state.idToken = null;
        state.user = null;
        localStorage.removeItem('code_verifier');
        localStorage.removeItem('state');
        clearTokensFromStorage();
        
        // Redirect to Keycloak logout endpoint to clear Keycloak session
        window.location.href = logoutUrl.href;
    };

    return {
        state,
        error,
        init,
        login,
        logout,
        handleCallback,
        refreshAccessToken,
        restoreSession,
        authorizedRequest,
        getUsername,
        getUserId,
        getUserEmail,
        getUserName,
        getUserRoles,
        getAccountConsoleUrl
    };
}
