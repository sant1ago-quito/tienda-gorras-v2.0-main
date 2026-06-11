import express from 'express';
import { dbAll, dbGet, dbRun } from '../database/init.js';

const router = express.Router();

// Obtener cola de envío
router.get('/', async (req, res) => {
  try {
    const queue = await dbAll(
      'SELECT * FROM send_queue ORDER BY created_at ASC'
    );
    res.json(queue);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener estado de una factura en cola
router.get('/status/:invoice_id', async (req, res) => {
  try {
    const queueItem = await dbGet(
      'SELECT * FROM send_queue WHERE invoice_id = ?',
      [req.params.invoice_id]
    );

    if (!queueItem) {
      return res.status(404).json({ error: 'No está en cola' });
    }

    res.json(queueItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener estadísticas de la cola
router.get('/stats', async (req, res) => {
  try {
    const stats = await dbGet(`
      SELECT 
        COUNT(CASE WHEN status = 'PENDIENTE' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'ENVIADA' THEN 1 END) as sent,
        COUNT(CASE WHEN status = 'ERROR' THEN 1 END) as errors
      FROM send_queue
    `);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
