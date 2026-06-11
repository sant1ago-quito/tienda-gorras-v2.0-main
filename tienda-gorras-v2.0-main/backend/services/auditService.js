import { dbRun } from '../database/init.js';

/**
 * Registrar evento de auditoría
 */
export async function logAudit(entity_type, entity_id, action, user_id, details) {
  try {
    await dbRun(`
      INSERT INTO audit_logs (entity_type, entity_id, action, user_id, details)
      VALUES (?, ?, ?, ?, ?)
    `, [entity_type, entity_id, action, user_id || 'SYSTEM', details || '']);

    console.log(`📋 Auditoría: ${entity_type} #${entity_id} - ${action}`);
  } catch (error) {
    console.error('Error registrando auditoría:', error);
  }
}
