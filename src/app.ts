import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { config } from './config/env';
import webhookRoutes from './routes/webhook.routes';
import productRoutes from './routes/product.routes';
import { apiLimiter } from './middleware/rate-limiter';

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply rate limiting to all requests
app.use(apiLimiter);

if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
}

app.use('/webhooks', webhookRoutes);
app.use('/products', productRoutes);

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

export default app;
