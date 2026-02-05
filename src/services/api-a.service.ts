import axios, { AxiosInstance, AxiosError } from 'axios';
import { config } from '../config/env';
import { authService } from './auth.service';

class ApiAService {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: config.apiAUrl,
            timeout: 5000, // 5s timeout
        });
    }

    /**
     * Fetches data with automatic retries and exponential backoff
     */
    async fetchData(endpoint: string, retries = 3, backoff = 1000): Promise<any> {
        try {
            const token = await authService.getAccessToken();
            const response = await this.client.get(endpoint, {
                headers: { Authorization: `Bearer ${token}` },
            });
            return response.data;
        } catch (error) {
            if (retries > 0 && this.isRetryableError(error)) {
                console.warn(`API A request failed. Retrying in ${backoff}ms... (${retries} retries left)`);
                await new Promise((resolve) => setTimeout(resolve, backoff));
                return this.fetchData(endpoint, retries - 1, backoff * 2);
            }
            throw error;
        }
    }

    private isRetryableError(error: any): boolean {
        if (axios.isAxiosError(error)) {
            // Retry on network errors or 5xx server errors
            return !error.response || (error.response.status >= 500 && error.response.status < 600);
        }
        return false;
    }
}

export const apiAService = new ApiAService();
