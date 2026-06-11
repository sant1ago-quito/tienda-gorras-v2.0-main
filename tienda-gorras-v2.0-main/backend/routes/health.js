import express from 'express';

const router = express.Router();

// Estado del servidor y conexión a Hacienda
router.get('/', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    offline_mode: true
  });
});

// Verificar conexión a Hacienda (simulado por ahora)
router.get('/connection', async (req, res) => {
  try {
    // En producción, hacer ping real a Hacienda
    const isConnected = Math.random() > 0.3; // Simulación: 70% conectado

    res.json({
      hacienda_connected: isConnected,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.json({
      hacienda_connected: false,
      error: error.message
    });
  }
});

export default router;
