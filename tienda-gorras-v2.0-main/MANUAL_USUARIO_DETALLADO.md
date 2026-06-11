# Manual de Usuario Detallado

## 1. Objetivo
Este manual describe paso a paso cómo usar la aplicación de facturación y gestión de inventario para la tienda de gorras. Está diseñado para usuarios finales que atienden ventas, generan facturas y controlan productos.

## 2. Requisitos previos
- El backend debe estar ejecutándose en `http://localhost:5000`.
- El frontend debe estar ejecutándose en `http://localhost:3000`.
- Se recomienda usar Google Chrome o Microsoft Edge para la mejor compatibilidad.

## 3. Iniciar sesión en la aplicación
1. Abre el navegador.
2. Ingresa la dirección: `http://localhost:3000`.
3. No hay pantalla de login en esta versión, por lo que el acceso es inmediato.

## 4. Navegación principal
La aplicación consta de las siguientes secciones:
- **Inventario**: administrar productos y verificar stock.
- **Nueva factura**: crear y emitir facturas.
- **Historial de facturas**: consultar facturas emitidas y su estado.
- **Cola de envío**: observar la sincronización con Hacienda.
- **Conexión**: estado de la red y sincronización.

## 5. Gestión de inventario
### 5.1 Agregar un producto nuevo
1. Selecciona la pestaña **Inventario**.
2. Completa el formulario con:
   - **SKU**: identificador único del producto.
   - **Nombre del producto**.
   - **Categoría**: por ejemplo, gorra, camiseta, accesorio.
   - **Precio unitario**.
   - **Stock inicial**.
   - **Stock mínimo**.
3. Haz clic en **Agregar Producto**.

### 5.2 Ver productos existentes
- El listado de productos muestra SKU, nombre, categoría, precio y cantidad en stock.
- Si el stock se acerca al mínimo, debes reponerlo pronto.

### 5.3 Ajuste de stock
- En esta versión, el stock se ajusta al emitir facturas.
- Para hacer correcciones manuales, usa una petición directa a la API o actualiza el producto desde el administrador.

## 6. Crear una factura
### 6.1 Datos del cliente
1. Ve a **Nueva factura**.
2. Ingresa:
   - **Nombre del cliente**.
   - **NIT/DUI** del cliente (opcional pero recomendable).
   - **Método de pago** (por ejemplo, efectivo).

### 6.2 Agregar artículos a la factura
1. Selecciona el producto desde el inventario.
2. Indica:
   - **Cantidad**.
   - **Talla** (si aplica).
   - **Color** (si aplica).
3. Haz clic en **Agregar**.
4. Repite por cada producto en la venta.

### 6.3 Revisar la factura
- Confirma que los precios, la cantidad y los subtotales sean correctos.
- El sistema calcula automáticamente el impto del 13%.

### 6.4 Emitir factura
1. Haz clic en **Emitir Factura**.
2. El sistema asigna un número correlativo.
3. La factura se guarda localmente y entra a la cola de envío.

## 7. Ver historial de facturas
### 7.1 Consultar facturas
- En la pestaña **Historial de facturas**, puedes ver todas las facturas creadas.
- El historial muestra el estado de cada factura.

### 7.2 Estados posibles
- **PENDIENTE**: factura creada localmente, pendiente de envío.
- **ENVIADA**: factura sincronizada con Hacienda.
- **ERROR**: ocurrió un problema durante el envío.

### 7.3 Descargar en PDF
- Busca el botón de descarga o ver PDF.
- Descarga el archivo para impresión o archivo físico.

## 8. Cola de envío y sincronización
### 8.1 Qué es la cola
- Cada factura se agrega a una cola FIFO.
- El sistema procesa las facturas en el mismo orden en que se crearon.

### 8.2 Ver el estado de la cola
- En la sección **Cola de envío**, se muestran:
  - Facturas pendientes.
  - Facturas enviadas.
  - Facturas con error.

### 8.3 Reintentos y errores
- Si el envío falla, se registra el error.
- El administrador debe revisar la causa y reintentar.

## 9. Uso offline
### 9.1 Crear ventas sin conexión
- El sistema permite emitir facturas aun sin Internet.
- Los datos se almacenan en local y se sincronizan después.

### 9.2 Volver a estar online
- Cuando la conexión se restablece, el sistema intenta enviar las facturas pendientes.
- El proceso es automático.

## 10. Buenas prácticas para el usuario
- Ingresa datos completos del cliente.
- Verifica el stock antes de emitir la venta.
- Genera una factura por cada venta.
- Revisa el estado de la cola si hay facturas pendientes.
- Descarga los PDFs de facturas importantes.

## 11. Solución de problemas comunes
### 11.1 El frontend no carga
- Verifica que el backend esté activo en `http://localhost:5000`.
- Asegúrate de que el frontend se está ejecutando en `http://localhost:3000`.

### 11.2 No puedo crear factura
- Confirma que el producto tiene stock suficiente.
- Verifica que todos los campos obligatorios estén completos.

### 11.3 La factura quedó en error
- Revisa la sección **Cola de envío**.
- Pide al administrador que revise la conexión a Hacienda o los logs.

## 12. Preguntas frecuentes
### ¿Puedo usar el sistema sin Internet?
Sí. Las facturas se crean localmente y se sincronizan cuando vuelve la conexión.

### ¿Puedo cancelar una factura?
No. En esta versión no existe opción de eliminar o cancelar facturas emitidas desde la interfaz.

### ¿Cómo verifico que la factura se envió?
Consulta el estado en el historial o en la cola de envío. Debe aparecer como **ENVIADA**.
