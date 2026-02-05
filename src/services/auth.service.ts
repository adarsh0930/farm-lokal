import axios from 'axios';
import redis from '../utils/redis';
import { config } from '../config/env';

interface TokenResponse {
    access_token: string;
    expires_in: number;
    token_type: string;
}

class AuthService {
    private tokenPromise: Promise<string> | null = null;
    private readonly CACHE_KEY = 'oauth:token';

    /**
     * Retrieves a valid access token.
     * Checks Redis cache first. If missing or expired, fetches a new one.
     * Handles concurrent requests by coalescing them into a single fetch.
     */
    async getAccessToken(): Promise<string> {
        // 1. Check Cache
        const cachedToken = await redis.get(this.CACHE_KEY);
        if (cachedToken) {
            return cachedToken;
        }

        // 2. Check in-flight promise (Request Coalescing)
        if (this.tokenPromise) {
            return this.tokenPromise;
        }

        // 3. Fetch New Token
        this.tokenPromise = this.fetchNewToken()
            .then((token) => {
                this.tokenPromise = null;
                return token;
            })
            .catch((err) => {
                this.tokenPromise = null;
                throw err;
            });

        return this.tokenPromise;
    }

    private async fetchNewToken(): Promise<string> {
        try {
            console.log('Fetching new access token from provider...');
            // Simulate external request if URL is mock
            // In a real scenario, this would be a POST to config.oauth.tokenUrl

            const response = await axios.post<TokenResponse>(config.oauth.tokenUrl!, {
                grant_type: 'client_credentials',
                client_id: config.oauth.clientId,
                client_secret: config.oauth.clientSecret,
                audience: 'https://api.external-service.com',
            }, {
                timeout: 5000 // 5s timeout
            });

            const { access_token, expires_in } = response.data;

            // Cache token with slight buffer (e.g., 60s) to avoid edge cases
            const ttl = Math.max(expires_in - 60, 60);
            await redis.set(this.CACHE_KEY, access_token, 'EX', ttl);

            return access_token;
        } catch (error) {
            console.error('Failed to fetch access token:', error);
            throw error;
        }
    }
}

export const authService = new AuthService();
