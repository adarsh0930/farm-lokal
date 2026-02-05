import { Router } from 'express';
import { apiBService } from '../services/api-b.service';

const router = Router();

router.post('/callback', async (req, res) => {
    const { event_id, ...payload } = req.body;

    if (!event_id) {
        return res.status(400).json({ error: 'Missing event_id' });
    }

    try {
        const result = await apiBService.processWebhook(event_id, payload);

        if (result === 'DUPLICATE') {
            return res.status(200).json({ status: 'ignored', reason: 'duplicate' });
        }

        res.status(200).json({ status: 'success' });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
