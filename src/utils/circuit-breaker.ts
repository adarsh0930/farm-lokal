import { EventEmitter } from 'events';

enum CircuitState {
    CLOSED,
    OPEN,
    HALF_OPEN,
}

interface CircuitBreakerOptions {
    failureThreshold: number;
    recoveryTimeout: number;
}

export class CircuitBreaker extends EventEmitter {
    private state: CircuitState = CircuitState.CLOSED;
    private failures = 0;
    private nextAttempt = Date.now();
    private options: CircuitBreakerOptions;

    constructor(options: CircuitBreakerOptions = { failureThreshold: 3, recoveryTimeout: 5000 }) {
        super();
        this.options = options;
    }

    async exec<T>(action: () => Promise<T>): Promise<T> {
        if (this.state === CircuitState.OPEN) {
            if (Date.now() > this.nextAttempt) {
                this.state = CircuitState.HALF_OPEN;
            } else {
                throw new Error('Circuit is OPEN');
            }
        }

        try {
            const result = await action();
            if (this.state === CircuitState.HALF_OPEN) {
                this.reset();
            }
            return result;
        } catch (error) {
            this.recordFailure();
            throw error;
        }
    }

    private recordFailure() {
        this.failures++;
        if (this.failures >= this.options.failureThreshold) {
            this.state = CircuitState.OPEN;
            this.nextAttempt = Date.now() + this.options.recoveryTimeout;
            console.warn(`Circuit Breaker OPEN. Next attempt in ${this.options.recoveryTimeout}ms`);
            this.emit('open');
        }
    }

    private reset() {
        this.failures = 0;
        this.state = CircuitState.CLOSED;
        this.emit('closed');
    }
}
