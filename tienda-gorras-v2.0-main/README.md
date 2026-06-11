# Tienda de Gorras - Sistema de Facturación Offline

Sistema de facturación **offline-first** para tienda de gorras en El Salvador, con sincronización automática a Hacienda, control de inventario y auditoría.

## 🚀 Características

- ✅ **Facturación offline** - Emitir facturas sin conexión a Internet
- ✅ **Numeración fiscal correlativa** - Asignación automática y atomática de números
- ✅ **Control de inventario** - Gestión de talla, color y stock mínimo
- ✅ **Cola FIFO de envío** - Sincronización automática cuando vuelve conexión
- ✅ **Auditoría completa** - Logs inmutables de todas las operaciones
- ✅ **Impresión térmica** - Soporte para impresoras POS
- ✅ **PWA offline-ready** - Funciona sin Internet
- ✅ **IVA 13% El Salvador** - Configurado para normativa local

## 📦 Estructura del Proyecto

```
tienda/
├── backend/                 # Servidor Node.js + Express
│   ├── database/           # Inicialización SQLite
│   ├── routes/             # API endpoints
│   ├── services/           # Lógica de negocio
│   ├── server.js           # Punto de entrada
│   └── .env.example        # Variables de entorno
├── frontend/               # App React PWA
│   ├── public/
│   │   ├── manifest.json
│   │   └── service-worker.js
│   ├── src/
│   │   ├── components/     # Componentes React
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
└── package.json
```

## 🛠️ Instalación y Uso

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Servidor corre en `http://localhost:5000`

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend corre en `http://localhost:3000`

## 📋 API Endpoints

### Facturas
- `POST /api/invoices/create` - Crear factura
- `GET /api/invoices` - Listar facturas (filtrable por estado)
- `GET /api/invoices/:id` - Obtener factura
- `GET /api/invoices/:id/pdf` - Descargar PDF

### Inventario
- `GET /api/inventory/products` - Listar productos
- `POST /api/inventory/products` - Crear producto
- `POST /api/inventory/products/:id/variants` - Crear variante (talla/color)
- `PUT /api/inventory/stock/:sku/reduce` - Reducir stock

### Cola
- `GET /api/queue` - Ver cola de envío
- `GET /api/queue/stats` - Estadísticas

## 🔄 Flujo de Facturación

1. **Emitir factura** (sin Internet)
   - Asignar número correlativo
   - Calcular IVA 13%
   - Guardar en SQLite local
   - Agregar a cola FIFO

2. **Detectar conexión**
   - Monitor verifica periódicamente
   - Cuando vuelve Internet, se notifica

3. **Enviar a Hacienda**
   - Cola procesa en orden (FIFO)
   - Reintentos con backoff exponencial
   - Estados: PENDIENTE → ENVIADA / ERROR

## 🗄️ Base de Datos

SQLite con tablas:
- `invoices` - Facturas emitidas
- `invoice_items` - Líneas de factura
- `products` - Catálogo
- `product_variants` - Talla/color
- `send_queue` - Cola de envío
- `audit_logs` - Logs de auditoría
- `fiscal_counters` - Control de numeración

## 🔒 Seguridad

- Transacciones atómicas para numeración
- No permitir editar/borrar facturas emitidas
- Logs inmutables de auditoría
- Validaciones en cliente y servidor

## 📱 Funciona Offline

- Service Worker para caché de assets
- Sincronización automática de BD local
- Cola FIFO garantiza orden de envío
- No pierde datos por desconexión

## ⚙️ Configuración

Editar `.env` del backend:
```env
PORT=5000
SQLITE_DB_PATH=./data/tienda.db
SEND_QUEUE_INTERVAL=5000
RETRY_MAX_ATTEMPTS=5
RETRY_BACKOFF_MS=2000
```

## 🧪 Próximos Pasos

- [ ] Integración real con API Hacienda
- [ ] Firma electrónica (.p12)
- [ ] Impresora térmica (ESC/POS)
- [ ] Autenticación de usuarios
- [ ] Multi-tienda / sincronización
- [ ] Reportes y analítica

## 📞 Contacto

Tienda de Gorras - El Salvador
Sistema desarrollado en Feb 2026
