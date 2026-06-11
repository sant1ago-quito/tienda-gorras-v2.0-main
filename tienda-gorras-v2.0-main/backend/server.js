import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './database/init.js';
import { initializeSendQueue } from './services/sendQueueService.js';
import { initializeConnectionMonitor } from './services/connectionMonitor.js';
import path from 'path';
import { fileURLToPath } from 'url';
import productsRoutes from './routes/products.js';
import invoiceRoutes from './routes/invoices.js';
import inventoryRoutes from './routes/inventory.js';
import queueRoutes from './routes/queue.js';
import healthRoutes from './routes/health.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Servir imágenes
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/products', productsRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/health', healthRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'Servidor de facturación en línea' });
});

// Initialize services
async function initializeApp() {
  try {
    console.log('🔧 Inicializando base de datos...');
    await initializeDatabase();
    
    console.log('📤 Inicializando cola de envío...');
    initializeSendQueue();
    
    console.log('🌐 Inicializando monitor de conexión...');
    initializeConnectionMonitor();
    
    app.listen(PORT, () => {
      console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error al inicializar la aplicación:', error);
    process.exit(1);
  }
}

initializeApp();
