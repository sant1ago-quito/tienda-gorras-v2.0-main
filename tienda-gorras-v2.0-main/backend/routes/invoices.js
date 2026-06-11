import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { dbRun, dbGet, dbAll } from '../database/init.js';
import { getNextFiscalNumber } from '../services/fiscalNumberService.js';
import { generatePDF } from '../services/pdfService.js';
import { logAudit } from '../services/auditService.js';
import { addToSendQueue } from '../services/sendQueueService.js';
import { sendInvoiceCopy } from '../services/emailService.js';

const router = express.Router();

// Crear factura
router.post('/create', async (req, res) => {
  try {
    const { client_name, client_id, customer_email, items, discount_amount = 0, payment_method } = req.body;

    // Validaciones
    if (!client_name || !items || items.length === 0 || !payment_method) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    // Validar que los items tengan las propiedades necesarias
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.unit_price || !item.quantity || !item.product_name) {
        return res.status(400).json({ 
          error: `Item ${i} no tiene las propiedades requeridas (unit_price, quantity, product_name)` 
        });
      }
    }

    // Obtener número fiscal correlativo
    const fiscal_number = await getNextFiscalNumber();
    const issued_at = new Date().toISOString();

    // Calcular totales
    let subtotal = 0;
    let tax_amount = 0;
    const TAX_RATE = 0.13; // IVA 13% El Salvador

    const processedItems = items.map(item => {
      const line_subtotal = parseFloat(item.unit_price) * parseInt(item.quantity);
      const item_tax = line_subtotal * TAX_RATE;
      subtotal += line_subtotal;
      tax_amount += item_tax;
      return {
        sku: item.sku || 'N/A',
        product_name: item.product_name,
        size: item.size || null,
        color: item.color || null,
        unit_price: parseFloat(item.unit_price),
        quantity: parseInt(item.quantity),
        line_subtotal,
        tax: item_tax,
        line_total: line_subtotal + item_tax
      };
    });

    const total = subtotal + tax_amount - discount_amount;

    // Insertar factura (BEGIN IMMEDIATE para garantizar atomicidad)
    const invoiceResult = await dbRun(`
      INSERT INTO invoices (
        fiscal_number, issued_at, client_name, client_id, client_email,
        subtotal, tax_amount, discount_amount, total,
        payment_method, state
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      fiscal_number, issued_at, client_name, client_id, customer_email || null,
      subtotal, tax_amount, discount_amount, total,
      payment_method, 'PENDIENTE'
    ]);

    const invoice_id = invoiceResult.id;

    // Insertar items
    for (const item of processedItems) {
      await dbRun(`
        INSERT INTO invoice_items (
          invoice_id, sku, product_name, size, color,
          unit_price, quantity, line_subtotal, tax, discount, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        invoice_id, item.sku, item.product_name, item.size, item.color,
        item.unit_price, item.quantity, item.line_subtotal, item.tax, 
        0, item.line_total
      ]);
    }

    // Reducir stock de los productos vendidos
    for (const item of processedItems) {
      const product = await dbGet(
        'SELECT id, sku, name, stock, sizes FROM products WHERE sku = ?',
        [item.sku]
      );

      if (!product) {
        continue;
      }

      if (item.size) {
        // Si tiene talla específica, actualizar el JSON de sizes
        let sizesObj = {};
        try {
          sizesObj = product.sizes ? JSON.parse(product.sizes) : {};
        } catch (e) {
          sizesObj = {};
        }

        const currentStock = parseInt(sizesObj[item.size] || 0);
        
        if (currentStock >= item.quantity) {
          // Reducir el stock de la talla específica
          sizesObj[item.size] = currentStock - item.quantity;
          
          // Calcular el stock total sumando todas las tallas
          const totalStock = Object.values(sizesObj).reduce((sum, qty) => sum + parseInt(qty || 0), 0);
          
          // Actualizar en la base de datos
          await dbRun(
            'UPDATE products SET stock = ?, sizes = ? WHERE id = ?',
            [totalStock, JSON.stringify(sizesObj), product.id]
          );
        }
      } else {
        // Sin talla específica, reducir el stock total
        const newStock = product.stock - item.quantity;
        if (newStock >= 0) {
          await dbRun(
            'UPDATE products SET stock = ? WHERE id = ?',
            [newStock, product.id]
          );
        }
      }
    }

    // Agregar a cola de envío
    await addToSendQueue(invoice_id, fiscal_number);

    let emailSent = null;
    let emailError = null;

    // Enviar copia por correo si el cliente proporcionó email
    if (customer_email) {
      try {
        await sendInvoiceCopy(customer_email, {
          fiscal_number,
          issued_at,
          client_name,
          client_id,
          payment_method,
          subtotal,
          tax_amount,
          total
        }, processedItems);

        emailSent = true;
        await logAudit('invoice', invoice_id, 'EMAIL_SENT', null,
          `Copia de factura enviada a ${customer_email}`);
      } catch (emailErr) {
        emailSent = false;
        emailError = emailErr.message;

        await logAudit('invoice', invoice_id, 'EMAIL_FAILED', null,
          `Error enviando copia a ${customer_email}: ${emailErr.message}`);
        console.error('Error enviando copia de factura por email:', emailErr);
      }
    }

    // Log de auditoría
    await logAudit('invoice', invoice_id, 'CREATE', null, 
      `Factura #${fiscal_number} emitida offline`);

    res.status(201).json({
      success: true,
      invoice_id,
      fiscal_number,
      issued_at,
      subtotal,
      tax_amount,
      discount_amount,
      total,
      state: 'PENDIENTE',
      customer_email: customer_email || null,
      email_sent: emailSent,
      email_error: emailError
    });

  } catch (error) {
    console.error('Error creando factura:', error);
    res.status(500).json({ error: error.message });
  }
});

// Obtener factura por ID
router.get('/:id', async (req, res) => {
  try {
    const invoice = await dbGet(
      'SELECT * FROM invoices WHERE id = ?',
      [req.params.id]
    );

    if (!invoice) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    const items = await dbAll(
      'SELECT * FROM invoice_items WHERE invoice_id = ?',
      [req.params.id]
    );

    res.json({ ...invoice, items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener todas las facturas con filtros
router.get('/', async (req, res) => {
  try {
    const { state, limit = 50, offset = 0 } = req.query;
    let sql = 'SELECT * FROM invoices';
    const params = [];

    if (state) {
      sql += ' WHERE state = ?';
      params.push(state);
    }

    sql += ' ORDER BY issued_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const invoices = await dbAll(sql, params);
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Actualizar estado de la factura
router.put('/:id', async (req, res) => {
  try {
    const { state, shipping_number } = req.body;
    const invoiceId = req.params.id;

    // Validar estado
    const validStates = ['PENDIENTE', 'PAGADO', 'PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];
    if (!state || !validStates.includes(state)) {
      return res.status(400).json({ error: 'Estado inválido' });
    }

    const invoice = await dbGet('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
    if (!invoice) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    // Construir la actualización
    let updateSql = 'UPDATE invoices SET state = ?';
    const params = [state];

    if (shipping_number) {
      updateSql += ', shipping_number = ?';
      params.push(shipping_number);
    }

    updateSql += ' WHERE id = ?';
    params.push(invoiceId);

    await dbRun(updateSql, params);

    // Si el estado cambia a PAGADO, reducir el stock
    if (state === 'PAGADO' && invoice.state !== 'PAGADO') {
      const items = await dbAll(
        'SELECT * FROM invoice_items WHERE invoice_id = ?',
        [invoiceId]
      );

      for (const item of items) {
        // Buscar el producto en la base de datos
        const product = await dbGet(
          'SELECT id, sku, name, stock, sizes FROM products WHERE sku = ?',
          [item.sku]
        );

        if (!product) {
          continue;
        }

        // Si tiene talla específica, actualizar el JSON de sizes
        if (item.size) {
          let sizesObj = {};
          try {
            sizesObj = product.sizes ? JSON.parse(product.sizes) : {};
          } catch (e) {
            sizesObj = {};
          }

          const currentStock = parseInt(sizesObj[item.size] || 0);
          
          if (currentStock >= item.quantity) {
            // Reducir el stock de la talla específica
            sizesObj[item.size] = currentStock - item.quantity;
            
            // Calcular el stock total sumando todas las tallas
            const totalStock = Object.values(sizesObj).reduce((sum, qty) => sum + parseInt(qty || 0), 0);
            
            // Actualizar en la base de datos
            await dbRun(
              'UPDATE products SET sizes = ?, stock = ? WHERE sku = ?',
              [JSON.stringify(sizesObj), totalStock, item.sku]
            );
            
            await logAudit('stock', product.id, 'REDUCE', null,
              `Stock reducido: ${item.sku} Talla ${item.size} - ${item.quantity} unidades (Factura #${invoice.fiscal_number})`);
          } else {
            console.warn(`⚠️ Stock insuficiente para talla ${item.size}: disponible=${currentStock}, requerido=${item.quantity}`);
          }
        } else {
          // Si no tiene talla específica, reducir stock general
          if (product.stock >= item.quantity) {
            await dbRun(
              'UPDATE products SET stock = stock - ? WHERE sku = ?',
              [item.quantity, item.sku]
            );
            
            await logAudit('stock', product.id, 'REDUCE', null,
              `Stock reducido: ${item.sku} - ${item.quantity} unidades (Factura #${invoice.fiscal_number})`);
          } else {
            console.warn(`⚠️ Stock insuficiente: ${item.sku}`);
          }
        }
      }
      
      console.log('✅ Reducción de stock completada');
    }

    // Log de auditoría
    await logAudit('invoice', invoiceId, 'UPDATE_STATE', 
      { old_state: invoice.state }, 
      `Estado cambió de ${invoice.state} a ${state}${shipping_number ? ` (Guía: ${shipping_number})` : ''}`);

    res.json({ success: true, state, shipping_number: shipping_number || null });
  } catch (error) {
    console.error('Error actualizando factura:', error);
    res.status(500).json({ error: error.message });
  }
});

// Descargar PDF de factura
router.get('/:id/pdf', async (req, res) => {
  try {
    const invoice = await dbGet(
      'SELECT * FROM invoices WHERE id = ?',
      [req.params.id]
    );

    if (!invoice) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    const items = await dbAll(
      'SELECT * FROM invoice_items WHERE invoice_id = ?',
      [req.params.id]
    );

    const pdf = await generatePDF({ ...invoice, items });
    res.contentType('application/pdf');
    res.send(pdf);

  } catch (error) {
    console.error('Error generando PDF:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
