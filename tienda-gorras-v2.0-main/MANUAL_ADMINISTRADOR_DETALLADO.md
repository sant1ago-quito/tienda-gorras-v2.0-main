# Manual de Administrador Detallado

## 1. Introducción
Este manual ofrece instrucciones completas para instalar, configurar, mantener y resolver problemas del sistema de facturación y gestión de inventario de la tienda de gorras.

## 2. Requisitos del sistema
- Node.js 18 o superior.
- npm 9 o superior.
- Un navegador moderno para la interfaz de administración.
- Permisos de lectura/escritura en la carpeta del proyecto.

## 3. Estructura del proyecto
- `backend/` - servidor Node.js y API.
- `frontend/` - aplicación React.
- `backend/data/` - base de datos SQLite.
- `backend/routes/` - rutas API.
- `backend/services/` - lógica de negocio.
- `frontend/src/components/` - componentes de la UI.

## 4. Instalación
### 4.1 Backend
1. Abre la terminal.
2. `cd backend`
3. `npm install`
4. Copia el archivo de configuración:
   - `copy .env.example .env` (Windows)
5. Edita `.env` con los valores correctos:
   - `PORT=5000`
   - `SQLITE_DB_PATH=./data/tienda.db`
   - `SEND_QUEUE_INTERVAL=5000`
   - `RETRY_MAX_ATTEMPTS=5`
   - `RETRY_BACKOFF_MS=2000`

### 4.2 Frontend
1. Abre otra terminal.
2. `cd frontend`
3. `npm install`

## 5. Ejecutar el sistema
### 5.1 Backend
- `cd backend`
- `npm start`
- Verifica el mensaje de inicio en la consola.

### 5.2 Frontend
- `cd frontend`
- `npm start`
- Abre `http://localhost:3000`.

## 6. Configuración de la base de datos
### 6.1 Inicialización de SQLite
- El backend crea la base de datos y tablas si no existen.
- El archivo principal es `backend/data/tienda.db`.

### 6.2 Respaldos
- Realiza copias regulares de `backend/data/tienda.db`.
- Antes de actualizaciones importantes, detén el backend y copia el archivo.

## 7. Estructura de tablas y datos
- `invoices` - facturas.
- `invoice_items` - líneas de factura.
- `products` - inventario de productos.
- `product_variants` - tallas y colores.
- `send_queue` - cola de facturas a enviar.
- `audit_logs` - registro de auditoría.
- `fiscal_counters` - numeración correlativa.

## 8. Rutas y API
### 8.1 Facturación
- `POST /api/invoices/create` - crear una factura.
- `GET /api/invoices` - obtener facturas.
- `GET /api/invoices/:id` - detalles de factura.
- `GET /api/invoices/:id/pdf` - descargar PDF.

### 8.2 Inventario
- `GET /api/inventory/products` - listar productos.
- `POST /api/inventory/products` - crear producto.
- `POST /api/inventory/products/:id/variants` - crear variante.
- `PUT /api/inventory/stock/:sku/reduce` - reducir stock.

### 8.3 Cola y salud
- `GET /api/queue` - ver estado de cola.
- `GET /api/queue/stats` - estadísticas de envío.
- `GET /api/health` - estado de salud del servicio.

## 9. Configuración avanzada
### 9.1 Variables de entorno
- `PORT`: puerto del backend.
- `SQLITE_DB_PATH`: ruta de la base de datos.
- `SEND_QUEUE_INTERVAL`: intervalo del procesador de cola.
- `RETRY_MAX_ATTEMPTS`: reintentos en envío.
- `RETRY_BACKOFF_MS`: espera entre reintentos.

### 9.2 Servicio de cola
- El servicio de cola procesa facturas pendientes cada `SEND_QUEUE_INTERVAL` ms.
- Usa reintentos exponenciales para manejar errores temporales.

### 9.3 Numeración fiscal
- El contador correlativo se administra en `fiscal_counters`.
- La numeración es atómica para evitar duplicados.

## 10. Mantenimiento
### 10.1 Actualizar dependencias
- Backend: `cd backend && npm update`
- Frontend: `cd frontend && npm update`

### 10.2 Reiniciar servicios
1. Detén el backend y frontend.
2. Inicia nuevamente.
3. Verifica que no haya errores en la consola.

### 10.3 Supervisión del estado
- Observa la consola del backend para errores.
- Revisa `Cola de envío` en el frontend.
- Confirma que `Historial de facturas` muestre estado correcto.

## 11. Resolución de problemas
### 11.1 Backend no responde
- Revisa el archivo `.env`.
- Confirma que no hay otro proceso usando el puerto 5000.
- Verifica permisos de escritura en `backend/data/`.

### 11.2 Frontend no encuentra la API
- Asegúrate de que `proxy` en `frontend/package.json` es `http://localhost:5000`.
- Verifica que el backend esté activo.

### 11.3 Facturas en estado ERROR
- Revisa la cola de envío y los logs.
- Corrige la conexión a Hacienda o el servicio de red.
- Reinicia el backend si es necesario.

## 12. Seguridad y notas importantes
- No se permiten eliminar facturas desde la interfaz.
- Mantén respaldos del archivo SQLite.
- En producción, usa HTTPS y controles de acceso.
- Protege el acceso a la base de datos y al servidor.

## 13. Mejoras futuras recomendadas
- Integración real con Hacienda.
- Firma electrónica y certificados `.p12`.
- Autenticación de usuarios.
- Reportes de ventas y control de caja.
- Soporte para impresoras térmicas.
- Multi-sucursal y sincronización centralizada.
