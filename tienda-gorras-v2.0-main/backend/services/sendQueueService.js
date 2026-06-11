import { dbRun, dbGet, dbAll } from '../database/init.js';
import { logAudit } from './auditService.js';

let sendQueueInterval;

/**
 * Agregar factura a cola de envío
 */
export async function addToSendQueue(invoice_id, fiscal_number) {
  try {
    await dbRun(`
      INSERT INTO send_queue (invoice_id, fiscal_number, status)
      VALUES (?, ?, 'PENDIENTE')
    `, [invoice_id, fiscal_number]);

    console.log(`✅ Factura #${fiscal_number} agregada a cola de envío`);
  } catch (error) {
    console.error('Error agregando a cola:', error);
  }
}

/**
 * Procesar cola de envío (FIFO)
 */
async function processSendQueue() {
  try {
    // Obtener próxima factura PENDIENTE
    const queueItem = await dbGet(`
      SELECT * FROM send_queue 
      WHERE status = 'PENDIENTE' 
      ORDER BY created_at ASC 
      LIMIT 1
    `);

    if (!queueItem) {
      return; // No hay pendientes
    }

    // Obtener datos de factura
    const invoice = await dbGet(
      'SELECT * FROM invoices WHERE id = ?',
      [queueItem.invoice_id]
    );

    // Simulación: enviar a Hacienda (por ahora mock)
    const success = await sendToHacienda(invoice, queueItem);

    if (success) {
      // Marcar como enviada
      await dbRun(
        `UPDATE send_queue SET status = 'ENVIADA' WHERE id = ?`,
        [queueItem.id]
      );

      await dbRun(
        `UPDATE invoices SET state = 'ENVIADA', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [queueItem.invoice_id]
      );

      await logAudit('invoice', queueItem.invoice_id, 'SENT_SUCCESS', null,
        `Factura #${queueItem.fiscal_number} enviada a Hacienda`);

      console.log(`✅ Factura #${queueItem.fiscal_number} enviada con éxito`);
    } else {
      // Incrementar reintentos
      const retry_count = (queueItem.retry_count || 0) + 1;
      const MAX_RETRIES = parseInt(process.env.RETRY_MAX_ATTEMPTS || 5);

      if (retry_count >= MAX_RETRIES) {
        // Marcar como error permanente
        await dbRun(
          `UPDATE send_queue SET status = 'ERROR', retry_count = ? WHERE id = ?`,
          [retry_count, queueItem.id]
        );

        await dbRun(
          `UPDATE invoices SET state = 'ERROR', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [queueItem.invoice_id]
        );

        await logAudit('invoice', queueItem.invoice_id, 'SENT_FAILED', null,
          `Factura #${queueItem.fiscal_number} falló tras ${retry_count} intentos`);

        console.log(`❌ Factura #${queueItem.fiscal_number} error permanente`);
      } else {
        // Reintentar después
        const backoff = parseInt(process.env.RETRY_BACKOFF_MS || 2000) * retry_count;
        const nextRetry = new Date(Date.now() + backoff);

        await dbRun(
          `UPDATE send_queue SET retry_count = ?, next_retry_at = ? WHERE id = ?`,
          [retry_count, nextRetry.toISOString(), queueItem.id]
        );

        console.log(`⏳ Factura #${queueItem.fiscal_number} reintentará en ${backoff}ms`);
      }
    }
  } catch (error) {
    console.error('Error procesando cola:', error);
  }
}

/**
 * Simulación: enviar a Hacienda
 * En producción, aquí iría el código real de firma y envío
 */
async function sendToHacienda(invoice, queueItem) {
  try {
    // TODO: Implementar envío real a Hacienda
    // Por ahora simular con 80% de éxito
    const success = Math.random() > 0.2;

    if (!success) {
      throw new Error('Simulación: error temporal de Hacienda');
    }

    return true;
  } catch (error) {
    console.error(`Error enviando factura #${queueItem.fiscal_number}:`, error.message);
    return false;
  }
}

/**
 * Inicializar monitor de cola
 */
export function initializeSendQueue() {
  const interval = parseInt(process.env.SEND_QUEUE_INTERVAL || 5000);

  sendQueueInterval = setInterval(() => {
    processSendQueue();
  }, interval);

  console.log(`📤 Cola de envío inicializada (cada ${interval}ms)`);
}

/**
 * Obtener resumen de cola
 */
export async function getQueueSummary() {
  const pending = await dbAll(
    "SELECT COUNT(*) as count FROM send_queue WHERE status = 'PENDIENTE'"
  );

  const errors = await dbAll(
    "SELECT COUNT(*) as count FROM send_queue WHERE status = 'ERROR'"
  );

  const sent = await dbAll(
    "SELECT COUNT(*) as count FROM send_queue WHERE status = 'ENVIADA'"
  );

  return {
    pending: pending[0]?.count || 0,
    errors: errors[0]?.count || 0,
    sent: sent[0]?.count || 0
  };
}
