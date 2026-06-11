import PDFDocument from 'pdfkit';

/**
 * Generar PDF de factura
 */
export async function generatePDF(invoice) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'letter' });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Encabezado
      doc.fontSize(20).text('FACTURA', 50, 50);
      doc.fontSize(10);
      doc.text(`Número: ${invoice.fiscal_number}`, 50, 80);
      doc.text(`Fecha: ${new Date(invoice.issued_at).toLocaleDateString()}`, 50, 95);

      // Datos del cliente
      doc.text(`Cliente: ${invoice.client_name}`, 50, 130);
      if (invoice.client_id) {
        doc.text(`NIT/DUI: ${invoice.client_id}`, 50, 145);
      }

      // Tabla de items
      doc.fontSize(10);
      const tableTop = 190;
      const itemHeight = 20;
      const colWidths = { desc: 250, qty: 70, price: 70, total: 70 };

      // Headers
      doc.text('Descripción', 50, tableTop);
      doc.text('Cant.', 50 + colWidths.desc, tableTop);
      doc.text('Precio', 50 + colWidths.desc + colWidths.qty, tableTop);
      doc.text('Total', 50 + colWidths.desc + colWidths.qty + colWidths.price, tableTop);

      // Items
      let y = tableTop + itemHeight;
      invoice.items.forEach(item => {
        const desc = `${item.product_name} ${item.size ? `(Talla: ${item.size})` : ''} ${item.color ? `(Color: ${item.color})` : ''}`;
        doc.text(desc, 50, y, { width: colWidths.desc });
        doc.text(item.quantity, 50 + colWidths.desc, y);
        doc.text(`$${item.unit_price.toFixed(2)}`, 50 + colWidths.desc + colWidths.qty, y);
        doc.text(`$${item.line_total.toFixed(2)}`, 50 + colWidths.desc + colWidths.qty + colWidths.price, y);
        y += itemHeight;
      });

      // Totales
      y += 20;
      doc.fontSize(11).text(`Subtotal: $${invoice.subtotal.toFixed(2)}`, 400, y);
      y += 20;
      doc.text(`IVA (13%): $${invoice.tax_amount.toFixed(2)}`, 400, y);
      if (invoice.discount_amount > 0) {
        y += 20;
        doc.text(`Descuento: -$${invoice.discount_amount.toFixed(2)}`, 400, y);
      }
      y += 20;
      doc.fontSize(12).text(`TOTAL: $${invoice.total.toFixed(2)}`, 400, y);

      // Estado
      y += 40;
      doc.fontSize(10).text(`Estado: ${invoice.state}`, 50, y);
      doc.text(`Método de pago: ${invoice.payment_method}`, 50, y + 20);

      doc.end();

    } catch (error) {
      reject(error);
    }
  });
}
