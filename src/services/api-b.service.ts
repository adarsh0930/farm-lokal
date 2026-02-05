import redis from '../utils/redis';

class ApiBService {
    private readonly PROCESSED_SET_KEY = 'webhook:processed_ids';

    /**
     * Processes a webhook event ensuring idempotency.
     * @param eventId Unique ID from the event
     * @param payload Event data
     */
    async processWebhook(eventId: string, payload: any): Promise<'PROCESSED' | 'DUPLICATE'> {
        // Check if already processed
        const isProcessed = await redis.sismember(this.PROCESSED_SET_KEY, eventId);

        if (isProcessed) {
            console.log(`Duplicate webhook event ignored: ${eventId}`);
            return 'DUPLICATE';
        }

        try {
            console.log(`Processing webhook event: ${eventId}`, payload);
            // ... Business logic to process the payload ...
            await this.simulateProcessing();

            // Mark as processed
            await redis.sadd(this.PROCESSED_SET_KEY, eventId);

            return 'PROCESSED';
        } catch (error) {
            console.error(`Error processing webhook ${eventId}:`, error);
            throw error;
        }
    }

    private async simulateProcessing() {
        return new Promise(resolve => setTimeout(resolve, 100));
    }
}

export const apiBService = new ApiBService();
