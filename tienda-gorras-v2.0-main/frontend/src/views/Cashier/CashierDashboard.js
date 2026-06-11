import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../../api';
import './CashierDashboard.css';

const PAYMENT_METHODS = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'otro', label: 'Otro' }
];

function CashierDashboard({ onLogout }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [skuSearch, setSkuSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [invoiceCreated, setInvoiceCreated] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    try {
      const res = await fetch(`${API_BASE}/products`);
      if (!res.ok) {
        throw new Error('No se pudo cargar el catálogo');
      }
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      setError(err.message || 'Error al cargar productos');
    }
  }

  const filteredProducts = products.filter(product => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [product.name, product.sku, product.category]
      .filter(Boolean)
      .some(value => String(value).toLowerCase().includes(term));
  });

  const addToCart = product => {
    if (!product || product.stock <= 0) return;
    setMessage('');
    setError('');
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, quantity) => {
    setCart(prev => prev.reduce((acc, item) => {
      if (item.id !== productId) return [...acc, item];
      if (quantity <= 0) return acc;
      return [...acc, { ...item, quantity }];
    }, []));
  };

  const removeFromCart = productId => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const tax = subtotal * 0.13;
  const total = subtotal + tax;

  const handleLogoutClick = () => {
    onLogout?.();
    navigate('/login');
  };

  const clearSale = () => {
    setCart([]);
    setCustomerName('');
    setCustomerId('');
    setCustomerEmail('');
    setPaymentMethod('efectivo');
    setInvoiceCreated(null);
    setMessage('');
    setError('');
    setSkuSearch('');
  };

  const handleCreateInvoice = async () => {
    setError('');
    setMessage('');

    if (!customerName.trim()) {
      setError('El nombre del cliente es obligatorio.');
      return;
    }

    if (cart.length === 0) {
      setError('Agrega al menos un producto al carrito.');
      return;
    }

    setLoading(true);

    try {
      const body = {
        client_name: customerName,
        client_id: customerId.trim(),
        customer_email: customerEmail.trim() || null,
        payment_method: paymentMethod,
        items: cart.map(item => ({
          sku: item.sku,
          product_name: item.name,
          size: item.size || null,
          color: item.color || null,
          unit_price: item.unit_price,
          quantity: item.quantity
        }))
      };

      const res = await fetch(`${API_BASE}/invoices/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo emitir la factura.');
      }

      setInvoiceCreated(data);
      setError('');
      if (data.customer_email) {
        if (data.email_sent) {
          setMessage(`Factura #${data.fiscal_number} creada y enviada correctamente a ${data.customer_email}.`);
        } else {
          setError(`Factura creada, pero no se pudo enviar copia a ${data.customer_email}: ${data.email_error || 'revise la configuración SMTP.'}`);
        }
      } else {
        setMessage(`Factura #${data.fiscal_number} creada con éxito. No se proporcionó correo del cliente.`);
      }

      setCart([]);
      setCustomerName('');
      setCustomerId('');
      setCustomerEmail('');
      
      // Actualizar disponibilidad de productos
      await fetchProducts();
    } catch (err) {
      setError(err.message || 'Error al crear factura.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddBySku = () => {
    const term = skuSearch.trim().toLowerCase();
    if (!term) return;

    const product = products.find(p => String(p.sku).toLowerCase() === term);
    if (!product) {
      setError(`No se encontró producto con SKU "${skuSearch}"`);
      return;
    }

    addToCart(product);
    setSkuSearch('');
  };

  return (
    <div className="cashier-dashboard">
      <header className="cashier-header">
        <div>
          <h1>💰 Sistema POS - Cajero</h1>
          <p>Vende desde aquí usando el catálogo de tu tienda y emite facturas inmediatas.</p>
        </div>
        <div className="cashier-actions">
          <button className="logout-btn" onClick={handleLogoutClick}>Cerrar sesión</button>
        </div>
      </header>

      <section className="cashier-main">
        <div className="pos-panel">
          <div className="pos-topbar">
            <div className="search-group">
              <label htmlFor="search">Buscar producto</label>
              <input
                id="search"
                type="text"
                placeholder="Buscar por nombre, SKU o categoría"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="sku-group">
              <label htmlFor="skuSearch">Agregar por SKU</label>
              <div className="sku-input-row">
                <input
                  id="skuSearch"
                  type="text"
                  placeholder="Ej. GORRA-001"
                  value={skuSearch}
                  onChange={e => setSkuSearch(e.target.value)}
                />
                <button type="button" onClick={handleAddBySku}>Agregar</button>
              </div>
            </div>
          </div>

          <div className="product-list">
            {filteredProducts.length === 0 ? (
              <div className="empty-state">No hay productos para mostrar.</div>
            ) : (
              <div className="products-grid">
                {filteredProducts.map(product => (
                  <article key={product.id} className="product-card">
                    <div className="product-card-header">
                      <span className="product-sku">{product.sku}</span>
                      <span className={`product-stock ${product.stock <= 5 ? 'low-stock' : ''}`}>
                        {product.stock} en stock
                      </span>
                    </div>
                    <h3>{product.name}</h3>
                    <p className="product-category">{product.category}</p>
                    <p className="product-price">${Number(product.unit_price).toFixed(2)}</p>
                    <button
                      className="add-product-btn"
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0}
                    >
                      {product.stock > 0 ? 'Agregar al carrito' : 'Agotado'}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="cart-panel">
          <div className="cart-header">
            <div>
              <h2>🛒 Carrito de venta</h2>
              <p>{cart.length} artículo(s)</p>
            </div>
          </div>

          {cart.length === 0 ? (
            <div className="empty-cart">El carrito está vacío. Agrega productos para comenzar.</div>
          ) : (
            <div className="cart-items">
              {cart.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-meta">
                    <strong>{item.name}</strong>
                    <span>{item.sku}</span>
                    <span>${item.unit_price.toFixed(2)} c/u</span>
                  </div>
                  <div className="cart-item-controls">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>-</button>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => updateQuantity(item.id, Number(e.target.value))}
                    />
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
                  </div>
                  <div className="cart-item-right">
                    <span>${(item.unit_price * item.quantity).toFixed(2)}</span>
                    <button className="remove-item-btn" onClick={() => removeFromCart(item.id)}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="checkout-panel">
            <div className="checkout-section">
              <label>Cliente</label>
              <input
                type="text"
                placeholder="Nombre del cliente"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
              />
            </div>

            <div className="checkout-section">
              <label>NIT / DUI</label>
              <input
                type="text"
                placeholder="Opcional"
                value={customerId}
                onChange={e => setCustomerId(e.target.value)}
              />
            </div>

            <div className="checkout-section">
              <label>Correo del cliente</label>
              <input
                type="email"
                placeholder="cliente@correo.com"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
              />
            </div>

            <div className="checkout-section">
              <label>Método de pago</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value)}
              >
                {PAYMENT_METHODS.map(method => (
                  <option key={method.value} value={method.value}>{method.label}</option>
                ))}
              </select>
            </div>

            <div className="sale-summary">
              <div className="summary-row">
                <span>Subtotal</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>
              <div className="summary-row">
                <span>IVA 13%</span>
                <strong>${tax.toFixed(2)}</strong>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <strong>${total.toFixed(2)}</strong>
              </div>
            </div>

            {error && <div className="message error">{error}</div>}
            {message && <div className="message success">{message}</div>}
            {invoiceCreated && (
              <div className="invoice-card">
                <p>Factura creada: <strong>#{invoiceCreated.fiscal_number}</strong></p>
                <p>Total: <strong>${invoiceCreated.total.toFixed(2)}</strong></p>
              </div>
            )}

            <button
              className="submit-btn"
              onClick={handleCreateInvoice}
              disabled={cart.length === 0 || loading}
            >
              {loading ? 'Emitiendo factura...' : 'Emitir factura'}
            </button>

            <button className="clear-btn" type="button" onClick={clearSale}>
              Limpiar venta
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}

export default CashierDashboard;
