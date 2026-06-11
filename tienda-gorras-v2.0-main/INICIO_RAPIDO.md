# 🚀 INICIO RÁPIDO - Sistema de Facturación Tienda Gorras

## Estado del Proyecto ✅

El sistema **está completamente funcional**:
- ✅ Backend Node.js + Express corriendo en `http://localhost:5000`
- ✅ Frontend React PWA corriendo en `http://localhost:3000`
- ✅ SQLite local con todas las tablas
- ✅ Cola FIFO de envío a Hacienda (simulada)
- ✅ Control de inventario
- ✅ Logs de auditoría
- ✅ Soporte offline con Service Worker

---

## 🎯 Para empezar

### Terminal 1: Backend (ya está corriendo)
```bash
cd backend
npm start
# Puerto: 5000
```

### Terminal 2: Frontend (ya está corriendo)
```bash
cd frontend
npm start
# Puerto: 3000
# Se abre automáticamente en navegador
```

---

## 📍 Acceso

- **Frontend (tienda)**: http://localhost:3000
- **Backend (API)**: http://localhost:5000
- **Base de datos**: `./data/tienda.db` (SQLite local)

---

## 🧪 Pasos para Probar

### 1. Agregar Productos al Inventario
1. Abre Frontend en http://localhost:3000
2. Haz clic en la pestaña **"📦 Inventario"**
3. Completa:
   - **SKU**: `GORRA-001`
   - **Nombre**: `Gorra Roja Clásica`
   - **Categoría**: `Gorra`
   - **Precio**: `25.00`
   - **Stock**: `50`
   - **Stock mínimo**: `5`
4. Clic en **"➕ Agregar Producto"**

**Repite con más productos:**
- Gorra Azul (`GORRA-002`, $25.00)
- Camiseta Negra (`CAMISETA-001`, $15.00)
- Gorra Blanca (`GORRA-003`, $28.00)

### 2. Crear tu Primera Factura
1. Pestaña **"📄 Nueva Factura"**
2. Datos del cliente:
   - **Nombre**: `Juan Pérez`
   - **NIT/DUI**: `12345678-9` (opcional)
3. Agregar productos:
   - **SKU**: `GORRA-001`
   - **Producto**: `Gorra Roja Clásica`
   - **Talla**: `M`
   - **Color**: `Rojo`
   - **Precio**: `25.00`
   - **Cantidad**: `2`
4. Clic en **"Agregar"**
5. Método de pago: `Efectivo`
6. Clic en **"✅ Emitir Factura"**

✅ **¡Factura creada!** Se asigna número correlativo automáticamente

### 3. Ver Historial de Facturas
1. Pestaña **"📋 Historial"**
2. Filtra por estado:
   - **⏳ Pendientes**: Esperando envío a Hacienda
   - **✅ Enviadas**: Sincronizadas con Hacienda
   - **❌ Errores**: Falló el envío
3. Haz clic en **"📥 PDF"** para descargar la factura

### 4. Monitor de Cola de Envío
1. Pestaña **"📤 Cola de Envío"**
2. Ve los estadísticos:
   - Facturas pendientes
   - Facturas enviadas
   - Facturas con error
3. La cola procesa **automáticamente** cada 5 segundos

### 5. Prueba Offline
1. **Abre DevTools** (F12)
2. Pestaña **Network**
3. Selecciona **Offline**
4. Intenta crear más facturas
5. ✅ **Funciona sin Internet** - se guardan localmente
6. Las facturas se sincronizarán cuando vuelva la conexión

---

## 📊 API Endpoints (para pruebas manuales)

### Crear Factura
```bash
curl -X POST http://localhost:5000/api/invoices/create \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "Juan Pérez",
    "client_id": "12345678-9",
    "payment_method": "efectivo",
    "items": [
      {
        "sku": "GORRA-001",
        "product_name": "Gorra Roja",
        "size": "M",
        "color": "Rojo",
        "unit_price": 25.00,
        "quantity": 2
      }
    ]
  }'
```

### Obtener Facturas Pendientes
```bash
curl http://localhost:5000/api/invoices?state=PENDIENTE
```

### Ver Cola de Envío
```bash
curl http://localhost:5000/api/queue
```

### Agregar Producto
```bash
curl -X POST http://localhost:5000/api/inventory/products \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "GORRA-001",
    "name": "Gorra Roja",
    "category": "gorra",
    "unit_price": 25.00,
    "stock": 100,
    "min_stock": 5
  }'
```

---

## 📁 Estructura de Archivos

```
tienda/
├── backend/
│   ├── database/init.js       # Esquema SQLite
│   ├── routes/
│   │   ├── invoices.js        # API facturas
│   │   ├── inventory.js       # API inventario
│   │   ├── queue.js           # API cola
│   │   └── health.js          # API salud
│   ├── services/
│   │   ├── fiscalNumberService.js  # Numeración correlativa
│   │   ├── sendQueueService.js     # Cola FIFO
│   │   ├── pdfService.js           # Generación PDF
│   │   ├── auditService.js         # Logs
│   │   └── connectionMonitor.js    # Detector de conexión
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── service-worker.js  # PWA offline
│   └── src/
│       ├── components/
│       │   ├── InvoiceForm.js      # Crear factura
│       │   ├── InvoiceList.js      # Historial
│       │   ├── InventoryManager.js # Gestión stock
│       │   ├── QueueStatus.js      # Monitor cola
│       │   └── ConnectionStatus.js # Indicador 🟢🔴
│       └── App.js
└── data/
    └── tienda.db  # Base de datos SQLite (se crea automáticamente)
```

---

## 🔄 Flujo de Sincronización

1. **Emitir factura offline**
   - Asigna número correlativo (ej: #1)
   - Calcula IVA 13%
   - Guarda en SQLite
   - Agrega a cola (`state = PENDIENTE`)

2. **Monitor verifica conexión**
   - Cada 10 segundos
   - Cuando detecta Internet: dispara sincronización

3. **Cola procesa automáticamente**
   - Cada 5 segundos
   - Toma factura más antigua con `state = PENDIENTE`
   - Intenta enviar a Hacienda
   - Si éxito: `state = ENVIADA`
   - Si error: reintentos con backoff (máx 5 intentos)
   - Si falla permanente: `state = ERROR`

---

## ⚙️ Configuración (.env)

Backend: `backend/.env`
```env
PORT=5000
SQLITE_DB_PATH=./data/tienda.db
SEND_QUEUE_INTERVAL=5000      # Procesar cola cada 5s
RETRY_MAX_ATTEMPTS=5           # Máximo 5 reintentos
RETRY_BACKOFF_MS=2000          # Espera entre reintentos
```

---

## 🚨 Troubleshooting

### React no compila
```bash
cd frontend
rm -rf node_modules
npm install
npm start
```

### Puerto 5000 en uso
```bash
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Base de datos corrupta
```bash
rm data/tienda.db
npm start  # Se recrea automáticamente
```

---

## 📝 Funcionalidades Implementadas

### Core ✅
- [x] Facturación offline
- [x] Numeración fiscal correlativa con locking transaccional
- [x] Cálculo automático de IVA 13%
- [x] Descuentos por ítem y por factura
- [x] Generación de PDF

### Inventario ✅
- [x] Catálogo de productos (gorras, ropa)
- [x] Variantes (talla, color)
- [x] Control de stock
- [x] Alertas de stock mínimo

### Sincronización ✅
- [x] Cola FIFO de envío
- [x] Detección automática de conexión
- [x] Reintentos con backoff exponencial
- [x] Logs de auditoría
- [x] Estados: PENDIENTE → ENVIADA / ERROR

### PWA ✅
- [x] Service Worker para offline
- [x] Caché de assets
- [x] Indicador de conexión 🟢🔴

---

## 🔮 Próximas Features

- [ ] Integración real con API Hacienda
- [ ] Firma electrónica (.p12)
- [ ] Impresora térmica ESC/POS
- [ ] Autenticación de usuarios
- [ ] Multi-terminal con sincronización
- [ ] Reportes y análisis
- [ ] Notas de crédito
- [ ] Exportación de datos

---

## 📞 Notas Importantes

1. **Sandbox de Hacienda**: Actualmente usa simulador. Para producción necesitas:
   - Credenciales de Hacienda
   - Certificado digital (.p12)
   - Validar esquema XML/JSON requerido

2. **Numeración**: Se asigna localmente en punto de venta. Hacienda **validará al recibir**.

3. **Auditoría**: Todos los eventos se registran en `audit_logs` inmutables.

4. **Respaldo**: BD SQLite está en `./data/tienda.db`. **Respalda regularmente**.

---

¡**Sistema listo para usar!** 🎉
Comienza agregando productos y emitiendo facturas.
