import { dbRun, dbGet } from '../database/init.js';

/**
 * Obtener el siguiente número fiscal de forma atómica.
 * Usa BEGIN IMMEDIATE para garantizar que no haya conflictos en concurrencia.
 */
export async function getNextFiscalNumber() {
  return new Promise((resolve, reject) => {
    // Usar BEGIN IMMEDIATE para lock transaccional
    dbRun('BEGIN IMMEDIATE').then(() => {
      dbGet('SELECT last_invoice_number FROM fiscal_counters WHERE id = 1')
        .then(row => {
          const nextNumber = (row?.last_invoice_number || 0) + 1;
          
          dbRun(
            'UPDATE fiscal_counters SET last_invoice_number = ? WHERE id = 1',
            [nextNumber]
          ).then(() => {
            dbRun('COMMIT').then(() => {
              resolve(nextNumber);
            }).catch(err => {
              dbRun('ROLLBACK').then(() => reject(err));
            });
          }).catch(err => {
            dbRun('ROLLBACK').then(() => reject(err));
          });
        })
        .catch(err => {
          dbRun('ROLLBACK').then(() => reject(err));
        });
    }).catch(reject);
  });
}

/**
 * Obtener el último número fiscal asignado
 */
export async function getLastFiscalNumber() {
  const row = await dbGet(
    'SELECT last_invoice_number FROM fiscal_counters WHERE id = 1'
  );
  return row?.last_invoice_number || 0;
}
