import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const emailFrom = process.env.EMAIL_FROM || 'no-reply@tiendagorras.com';

let transporter;

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
    throw new Error('El servidor de correo no está configurado. Configure SMTP_HOST, SMTP_PORT, SMTP_USER y SMTP_PASS.');
  }

  transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(smtpPort),
    secure: Number(smtpPort) === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  return transporter;
}

function getLogoBuffer() {
  try {
    const logoPath = path.join(__dirname, '../../frontend/src/BCDLogo.png');
    return fs.readFileSync(logoPath);
  } catch (err) {
    console.error('Error al leer logo:', err);
    return null;
  }
}

function generateInvoicePDF(invoice, items) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'letter', margin: 50 });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Logo
      const logoBuffer = getLogoBuffer();
      if (logoBuffer) {
        try {
          doc.image(logoBuffer, 50, 40, { width: 80 });
        } catch (err) {
          console.error('Error al insertar logo en PDF:', err);
        }
      }

      // Título
      doc.fontSize(24).font('Helvetica-Bold').text('FACTURA ELECTRÓNICA', 150, 50);
      doc.fontSize(10).font('Helvetica').text(`Factura: #${invoice.fiscal_number}`, 150, 85);

      // Línea separadora
      doc.moveTo(50, 130).lineTo(550, 130).stroke();

      // Información general
      doc.fontSize(11).font('Helvetica-Bold').text('Información de la Factura', 50, 145);
      doc.fontSize(10).font('Helvetica');
      const fecha = new Date(invoice.issued_at);
      const fechaFormato = fecha.toLocaleDateString('es-SV', { year: 'numeric', month: '2-digit', day: '2-digit' });
      doc.text(`Fecha: ${fechaFormato}`, 50, 165);
      doc.text(`Método de Pago: ${invoice.payment_method}`, 50, 182);

      // Cliente
      doc.fontSize(11).font('Helvetica-Bold').text('Cliente', 50, 215);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Nombre: ${invoice.client_name}`, 50, 235);
      if (invoice.client_id) {
        doc.text(`NIT/DUI: ${invoice.client_id}`, 50, 252);
      }

      // Tabla de productos
      const tableTop = 300;
      const colWidths = { desc: 230, qty: 50, price: 80, total: 90 };
      const cellHeight = 25;

      // Headers de tabla
      doc.rect(50, tableTop, colWidths.desc + colWidths.qty + colWidths.price + colWidths.total, cellHeight).fill('#2a74ff');
      doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
      doc.text('Producto', 60, tableTop + 6, { width: colWidths.desc - 10 });
      doc.text('Cant.', 50 + colWidths.desc + 5, tableTop + 6, { width: colWidths.qty - 10, align: 'center' });
      doc.text('Precio', 50 + colWidths.desc + colWidths.qty + 5, tableTop + 6, { width: colWidths.price - 10, align: 'right' });
      doc.text('Total', 50 + colWidths.desc + colWidths.qty + colWidths.price + 5, tableTop + 6, { width: colWidths.total - 10, align: 'right' });

      // Filas de productos
      doc.fillColor('#000000').font('Helvetica');
      let y = tableTop + cellHeight;
      items.forEach((item, index) => {
        const bgColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';
        doc.rect(50, y, colWidths.desc + colWidths.qty + colWidths.price + colWidths.total, cellHeight).fill(bgColor);
        doc.fillColor('#000000').fontSize(9);
        const desc = `${item.product_name}${item.size ? ` (${item.size})` : ''}${item.color ? ` ${item.color}` : ''}`;
        doc.text(desc, 60, y + 5, { width: colWidths.desc - 10, height: cellHeight - 10 });
        doc.text(item.quantity, 50 + colWidths.desc + 5, y + 8, { width: colWidths.qty - 10, align: 'center' });
        doc.text(`$${item.unit_price.toFixed(2)}`, 50 + colWidths.desc + colWidths.qty + 5, y + 8, { width: colWidths.price - 10, align: 'right' });
        doc.text(`$${item.line_total.toFixed(2)}`, 50 + colWidths.desc + colWidths.qty + colWidths.price + 5, y + 8, { width: colWidths.total - 10, align: 'right' });
        y += cellHeight;
      });

      // Totales
      const totalsY = y + 15;
      doc.fontSize(10).font('Helvetica');
      doc.text('Subtotal:', 350, totalsY, { width: 100, align: 'right' });
      doc.text(`$${invoice.subtotal.toFixed(2)}`, 460, totalsY, { width: 80, align: 'right' });

      doc.text('IVA (13%):', 350, totalsY + 20, { width: 100, align: 'right' });
      doc.text(`$${invoice.tax_amount.toFixed(2)}`, 460, totalsY + 20, { width: 80, align: 'right' });

      doc.font('Helvetica-Bold').fontSize(12);
      doc.rect(350, totalsY + 45, 190, 30).fill('#2a74ff');
      doc.fillColor('#ffffff').text('TOTAL', 360, totalsY + 52, { width: 80 });
      doc.text(`$${invoice.total.toFixed(2)}`, 460, totalsY + 52, { width: 80, align: 'right' });

      // Pie de página
      doc.fontSize(9).fillColor('#666666').font('Helvetica');
      doc.text('Gracias por tu compra. Conserva este documento como comprobante de pago.', 50, 700, { align: 'center' });
      doc.text('Para soporte, responde a este correo.', 50, 715, { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function buildInvoiceHtml(invoice, items) {
  const rows = items.map(item => `
    <tr>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e0e0e0;">${item.product_name}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e0e0e0;">${item.sku}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e0e0e0; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e0e0e0; text-align: right;">$${item.unit_price.toFixed(2)}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e0e0e0; text-align: right;">$${item.line_total.toFixed(2)}</td>
    </tr>`).join('');

  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f7fb; padding: 24px;">
      <div style="max-width: 700px; margin: 0 auto; background: #ffffff; border-radius: 16px; box-shadow: 0 18px 50px rgba(20, 30, 60, 0.08); overflow: hidden;">
        <div style="background: linear-gradient(135deg, #2a74ff 0%, #0a6cd8 100%); color: #fff; padding: 28px 32px; text-align: center;">
          <h1 style="margin: 0; font-size: 26px; letter-spacing: 0.5px;">Factura Tienda Gorras</h1>
          <p style="margin: 8px 0 0; opacity: 0.88;">Gracias por tu compra. Consulta el PDF adjunto para ver los detalles.</p>
        </div>

        <div style="padding: 28px 32px 20px; color: #262626;">
          <div style="display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 20px;">
            <div style="flex: 1 1 220px; min-width: 180px; background: #f4f7ff; border-radius: 12px; padding: 16px;">
              <p style="margin: 0 0 8px; font-weight: 700; color: #2b4ea2;">Factura</p>
              <p style="margin: 0; font-size: 1rem;">#${invoice.fiscal_number}</p>
            </div>
            <div style="flex: 1 1 220px; min-width: 180px; background: #f4f7ff; border-radius: 12px; padding: 16px;">
              <p style="margin: 0 0 8px; font-weight: 700; color: #2b4ea2;">Cliente</p>
              <p style="margin: 0;">${invoice.client_name}</p>
            </div>
            <div style="flex: 1 1 220px; min-width: 180px; background: #f4f7ff; border-radius: 12px; padding: 16px;">
              <p style="margin: 0 0 8px; font-weight: 700; color: #2b4ea2;">Total</p>
              <p style="margin: 0; font-size: 1rem; font-weight: 700; color: #2a74ff;">$${invoice.total.toFixed(2)}</p>
            </div>
          </div>

          <p style="margin: 20px 0; color: #4a5568; line-height: 1.6;">Adjunto encontrarás tu factura en PDF. Conserva este comprobante de pago. Si tienes dudas, responde a este correo.</p>
        </div>
      </div>
    </div>
  `;
}

export async function sendInvoiceCopy(customerEmail, invoice, items) {
  if (!customerEmail) {
    throw new Error('Dirección de correo del cliente no proporcionada');
  }

  const html = buildInvoiceHtml(invoice, items);
  const text = `Factura No. ${invoice.fiscal_number}\nCliente: ${invoice.client_name}\nTotal: $${invoice.total.toFixed(2)}\n\nGracias por su compra.`;

  // Generar PDF
  const pdfBuffer = await generateInvoicePDF(invoice, items);

  const currentTransporter = getTransporter();
  await currentTransporter.sendMail({
    from: emailFrom,
    to: customerEmail,
    subject: 'Factura electrónica por compra en línea',
    text,
    html,
    attachments: [
      {
        filename: `Factura_${invoice.fiscal_number}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  });
}
