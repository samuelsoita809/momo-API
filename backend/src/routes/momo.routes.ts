import { Router } from 'express';
import { MomoService } from '../services/momo.service';

const router = Router();
const collectionService = new MomoService('collection');

router.post('/request-payment', async (req, res) => {
  try {
    const result = await collectionService.requestToPay(req.body);
    res.json(result);
  } catch (error: any) {
    const errorDetails = error.response?.data || error.message;
    console.error('RequestToPay Error:', errorDetails);
    res.status(500).json(errorDetails);
  }
});

router.get('/status/:id', async (req, res) => {
  try {
    const result = await collectionService.getStatus(req.params.id);
    res.json(result);
  } catch (error: any) {
    const errorDetails = error.response?.data || error.message;
    console.error('Status Error:', errorDetails);
    res.status(500).json(errorDetails);
  }
});

router.post('/webhook', async (req, res) => {
  console.log('MTN MoMo Webhook Received:', req.body);
  const { referenceId, status } = req.body;

  if (referenceId && status) {
    try {
      await db.update(transactions)
        .set({ 
          status,
          rawResponse: JSON.stringify(req.body),
          updatedAt: new Date().toISOString()
        })
        .where(eq(transactions.referenceId, referenceId));
      console.log(`Transaction ${referenceId} updated via webhook to ${status}`);
    } catch (error) {
      console.error('Webhook update failed:', error);
    }
  }

  res.status(204).send();
});

export default router;
