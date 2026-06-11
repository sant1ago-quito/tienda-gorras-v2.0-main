import React, { useEffect, useState } from 'react';
import API_BASE from '../../api';
import './ClientStore.css';

function ClientStore() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState({});
  const [clientEmail, setClientEmail] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [checkoutStatus, setCheckoutStatus] = useState('');
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    setSelectedSizes(prev => {
      const next = { ...prev };
      products.forEach(product => {
        const sizes = parseSizes(product.sizes);
        if (sizes && !next[product.id]) {
          const firstAvailable = Object.entries(sizes).find(([_size, qty]) => Number(qty) > 0);
          if (firstAvailable) {
            next[product.id] = firstAvailable[0];
          }
        }
      });
      return next;
    });
  }, [products]);

  const parseSizes = (sizesData) => {
    if (!sizesData) return null;
    if (typeof sizesData === 'object') return sizesData;
    try {
      return JSON.parse(sizesData);
    } catch (err) {
      return null;
    }
  };

  async function fetchProducts() {
    try {
      const res = await fetch(`${API_BASE}/products`);
      if (!res.ok) {
        throw new Error('Error al cargar productos');
      }
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error('Error fetching products', err);
    }
  }

  const addToCart = (product) => {
    const sizes = parseSizes(product.sizes);
    const selectedSize = sizes ? selectedSizes[product.id] : null;

    if (sizes && !selectedSize) {
      setCheckoutError('Selecciona una talla antes de agregar este producto.');
      setCheckoutStatus('');
      return;
    }

    const itemId = sizes ? `${product.id}-${selectedSize}` : product.id;
    const existingItem = cart.find(item => item.id === itemId);

    if (existingItem) {
      setCart(cart.map(item =>
        item.id === itemId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        ...product,
        id: itemId,
        quantity: 1,
        size: selectedSize || null
      }] );
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      setCart(cart.map(item =>
        item.id === productId ? { ...item, quantity } : item
      ));
    }
  };

  const handleSelectSize = (productId, size) => {
    setSelectedSizes(prev => ({
      ...prev,
      [productId]: size
    }));
    setCheckoutError('');
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setCheckoutError('Agrega al menos un producto al carrito antes de pagar.');
      setCheckoutStatus('');
      return;
    }

    if (!clientEmail.trim()) {
      setCheckoutError('Ingresa tu correo electrónico para recibir la factura.');
      setCheckoutStatus('');
      return;
    }

    if (!cardNumber.trim() || !cardExpiry.trim() || !cardCvc.trim()) {
      setCheckoutError('Ingresa los datos completos de tu tarjeta para pagar.');
      setCheckoutStatus('');
      return;
    }

    setCheckoutError('');
    setCheckoutStatus('Procesando tu compra...');

    try {
      const response = await fetch(`${API_BASE}/invoices/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          client_name: 'Cliente en línea',
          client_id: null,
          customer_email: clientEmail,
          payment_method: `Tarjeta ···· ${cardNumber.slice(-4)}`,
          items: cart.map(item => ({
            sku: item.sku || item.id?.toString() || 'N/A',
            product_name: item.name,
            size: item.size || null,
            color: item.color || null,
            unit_price: item.unit_price,
            quantity: item.quantity
          }))
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Fallo en el proceso de pago.');
      }

      setCheckoutStatus(`¡Compra confirmada! Enviamos tu factura a ${clientEmail}.`);
      setCart([]);
      setClientEmail('');
      setShowCart(false);
    } catch (error) {
      setCheckoutError(error.message || 'No se pudo procesar el pago.');
      setCheckoutStatus('');
      console.error('Checkout error:', error);
    }
  };

  const calculateTotal = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
    const tax = subtotal * 0.13;
    return { subtotal, tax, total: subtotal + tax };
  };

  const { subtotal, tax, total } = calculateTotal();

  return (
    <div className="client-store">
      {/* Header */}
      <header className="client-header">
        <div className="header-content">
          <h1>👒 Tienda de Gorras Premium</h1>
          <button 
            className="cart-btn"
            onClick={() => setShowCart(!showCart)}
          >
            🛒 Carrito ({cart.length})
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="store-container">
        {/* Productos */}
        <div className={`products-section ${showCart ? 'hidden-mobile' : ''}`}>
          <h2>Nuestros Productos</h2>
          
          {products.length === 0 ? (
            <div className="empty">No hay productos disponibles</div>
          ) : (
            <div className="products-grid">
              {products.map(product => (
                <div key={product.id} className="product-card">
                  <div className="product-image">
                    {product.image_url ? <img src={product.image_url} alt={product.name} /> : <div className="placeholder">👒</div>}
                  </div>
                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p className="category">{product.category}</p>
                    <p className="price">${product.unit_price.toFixed(2)}</p>
                    {(() => {
                      const sizes = parseSizes(product.sizes);
                      const selectedSize = sizes ? selectedSizes[product.id] : null;
                      const availableQty = sizes
                        ? Number(sizes[selectedSize] || 0)
                        : product.stock;

                      return (
                        <>
                          {sizes && Object.keys(sizes).length > 0 && (
                            <div className="size-selector">
                              <p className="size-label">Selecciona talla</p>
                              <div className="sizes-chips">
                                {Object.entries(sizes).map(([size, qty]) => (
                                  <button
                                    key={size}
                                    type="button"
                                    className={`size-chip ${selectedSize === size ? 'active' : ''}`}
                                    disabled={Number(qty) <= 0}
                                    onClick={() => handleSelectSize(product.id, size)}
                                  >
                                    {size} {Number(qty) > 0 ? `(${qty})` : 'Agotado'}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <p className="stock">
                            {sizes && Object.keys(sizes).length > 0
                              ? selectedSize
                                ? `Talla ${selectedSize}: ${availableQty} disponibles`
                                : `Stock total: ${product.stock}`
                              : `Stock: ${product.stock}`}
                          </p>

                          <button
                            className="add-btn"
                            onClick={() => addToCart(product)}
                            disabled={availableQty <= 0}
                          >
                            {availableQty > 0 ? 'Agregar al Carrito' : 'Agotado'}
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Carrito */}
        {showCart && (
          <aside className="cart-section">
            <div className="cart-header-row">
              <h2>🛒 Tu Carrito</h2>
              <button className="close-cart-btn" onClick={() => setShowCart(false)}>✕</button>
            </div>
            
            {cart.length === 0 ? (
              <p className="empty-cart">Tu carrito está vacío</p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => (
                    <div key={item.id} className="cart-item">
                      <div className="item-details">
                        <h4>{item.name}</h4>
                        <p>${item.unit_price.toFixed(2)}</p>
                        {item.size && <p className="item-size">Talla: {item.size}</p>}
                      </div>
                      <div className="item-quantity">
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>−</button>
                        <input
                          type="number"
                          value={item.quantity}
                          min="1"
                          onChange={(e) => updateQuantity(item.id, parseInt(e.target.value, 10) || 1)}
                        />
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
                      </div>
                      <div className="item-total">
                        ${(item.unit_price * item.quantity).toFixed(2)}
                      </div>
                      <button
                        className="remove-btn"
                        onClick={() => removeFromCart(item.id)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div className="checkout-email-group">
                  <label htmlFor="checkoutEmail">Correo para recibir tu factura</label>
                  <input
                    id="checkoutEmail"
                    type="email"
                    placeholder="correo@ejemplo.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                  />
                </div>

                <div className="checkout-card-group">
                  <div className="card-field">
                    <label htmlFor="cardNumber">Número de tarjeta</label>
                    <input
                      id="cardNumber"
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      maxLength={19}
                    />
                  </div>
                  <div className="card-field small">
                    <label htmlFor="cardExpiry">Expiración</label>
                    <input
                      id="cardExpiry"
                      type="text"
                      placeholder="MM/AA"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      maxLength={5}
                    />
                  </div>
                  <div className="card-field small">
                    <label htmlFor="cardCvc">CVC</label>
                    <input
                      id="cardCvc"
                      type="text"
                      placeholder="CVC"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      maxLength={4}
                    />
                  </div>
                </div>

                <div className="cart-summary">
                  <div className="summary-row">
                    <span>Subtotal:</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="summary-row">
                    <span>IVA (13%):</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div className="summary-row total">
                    <span>Total:</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>

                {checkoutError && <div className="checkout-message error">{checkoutError}</div>}
                {checkoutStatus && <div className="checkout-message success">{checkoutStatus}</div>}

                <button className="checkout-btn" onClick={handleCheckout}>
                  Proceder al Pago
                </button>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

export default ClientStore;
