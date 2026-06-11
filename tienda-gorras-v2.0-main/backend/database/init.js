import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.SQLITE_DB_PATH || path.join(__dirname, '../data/tienda.db');

// Crear directorio data si no existe
if (!fs.existsSync(path.dirname(dbPath))) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
}

export const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error abriendo BD:', err);
  } else {
    console.log('✅ Base de datos SQLite conectada');
  }
});

// Promisify database operations
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

// Initialize schema
export async function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Tabla de productos (gorras, ropa)
      db.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sku TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          unit_price REAL NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0,
          min_stock INTEGER NOT NULL DEFAULT 5,
          sizes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // 👉 Asegurar columnas nuevas (ignora si ya existen)
      db.run(`ALTER TABLE products ADD COLUMN image_url TEXT`, (err) => {
        if (err && !String(err.message).includes('duplicate column')) {
          console.error('Error add image_url:', err);
        }
      });

      db.run(`ALTER TABLE products ADD COLUMN description TEXT`, (err) => {
        if (err && !String(err.message).includes('duplicate column')) {
          console.error('Error add description:', err);
        }
      });

      db.run(`ALTER TABLE products ADD COLUMN sizes TEXT`, (err) => {
        if (err && !String(err.message).includes('duplicate column')) {
          console.error('Error add sizes:', err);
        }
      });

      // Tabla de variantes (talla, color)
      db.run(`
        CREATE TABLE IF NOT EXISTS product_variants (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id INTEGER NOT NULL,
          size TEXT NOT NULL,
          color TEXT NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0,
          sku_variant TEXT UNIQUE NOT NULL,
          FOREIGN KEY (product_id) REFERENCES products(id),
          UNIQUE(product_id, size, color)
        )
      `);

      // Tabla de facturas
      db.run(`
        CREATE TABLE IF NOT EXISTS invoices (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          fiscal_number INTEGER UNIQUE NOT NULL,
          issued_at DATETIME NOT NULL,
          client_name TEXT NOT NULL,
          client_id TEXT,
          subtotal REAL NOT NULL,
          tax_amount REAL NOT NULL,
          discount_amount REAL NOT NULL DEFAULT 0,
          total REAL NOT NULL,
          payment_method TEXT NOT NULL,
          state TEXT NOT NULL DEFAULT 'PENDIENTE',
          signed INTEGER DEFAULT 0,
          signature TEXT,
          send_attempts INTEGER DEFAULT 0,
          last_error TEXT,
          hacienda_response TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Agregar columna shipping_number si no existe
      db.run(`ALTER TABLE invoices ADD COLUMN shipping_number TEXT`, (err) => {
        if (err && !String(err.message).includes('duplicate column')) {
          console.error('Error add shipping_number:', err);
        }
      });

      db.run(`ALTER TABLE invoices ADD COLUMN client_email TEXT`, (err) => {
        if (err && !String(err.message).includes('duplicate column')) {
          console.error('Error add client_email:', err);
        }
      });

      // Tabla de items de factura
      db.run(`
        CREATE TABLE IF NOT EXISTS invoice_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          invoice_id INTEGER NOT NULL,
          sku TEXT NOT NULL,
          product_name TEXT NOT NULL,
          size TEXT,
          color TEXT,
          unit_price REAL NOT NULL,
          quantity INTEGER NOT NULL,
          line_subtotal REAL NOT NULL,
          tax REAL NOT NULL,
          discount REAL NOT NULL DEFAULT 0,
          line_total REAL NOT NULL,
          FOREIGN KEY (invoice_id) REFERENCES invoices(id)
        )
      `);

      // Tabla de cola de envío
      db.run(`
        CREATE TABLE IF NOT EXISTS send_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          invoice_id INTEGER NOT NULL UNIQUE,
          fiscal_number INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDIENTE',
          retry_count INTEGER DEFAULT 0,
          last_retry_at DATETIME,
          next_retry_at DATETIME,
          error_message TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (invoice_id) REFERENCES invoices(id)
        )
      `);

      // Tabla de logs de auditoría
      db.run(`
        CREATE TABLE IF NOT EXISTS audit_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          entity_type TEXT NOT NULL,
          entity_id INTEGER,
          action TEXT NOT NULL,
          user_id TEXT,
          details TEXT,
          ip_address TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabla de control de numeración fiscal
      db.run(`
        CREATE TABLE IF NOT EXISTS fiscal_counters (
          id INTEGER PRIMARY KEY,
          last_invoice_number INTEGER NOT NULL DEFAULT 0,
          lock_version INTEGER DEFAULT 0
        )
      `, (err) => {
        if (err) {
          reject(err);
        } else {
          // Inicializar contador si no existe
          db.run(`
            INSERT OR IGNORE INTO fiscal_counters (id, last_invoice_number)
            VALUES (1, 0)
          `, (err) => {
            if (err) reject(err);
            else resolve();
          });
        }
      });
    });
  });
}

export default db;
