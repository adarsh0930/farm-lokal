import Redis from 'ioredis';
import { config } from '../config/env';

const redis = new Redis(config.redisUrl || 'redis://localhost:6379', {
    lazyConnect: true,
    retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
});

redis.on('error', (err) => {
    console.error('Redis connection error:', err);
});

redis.on('connect', () => {
    console.log('Redis connected');
});

export default redis;
