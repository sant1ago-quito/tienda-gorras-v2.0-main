import React, { useState } from 'react';
import axios from 'axios';
import API_BASE from '../api';
import './InvoiceForm.css';

function InvoiceForm({ initialItems = [], onClose }) {
  const [formData, setFormData] = useState({
    client_name: '',
    client_id: '',
    payment_method: 'efectivo',
    items: initialItems || []
  });
  const [newItem, setNewItem] = useState({
    sku: '',
    product_name: '',
    size: '',
    color: '',
    unit_price: '',
    quantity: 1
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  const handleAddItem = () => {
    if (!newItem.sku || !newItem.product_name || !newItem.unit_price || !newItem.quantity) {
      alert('Completa todos los campos del producto');
      return;
    }

    setFormData({
      ...formData,
      items: [...formData.items, { ...newItem, unit_price: parseFloat(newItem.unit_price) }]
    });

    setNewItem({
      sku: '',
      product_name: '',
      size: '',
      color: '',
      unit_price: '',
      quantity: 1
    });
  };

  const handleRemoveItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
    const tax = subtotal * 0.13;
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.client_name || formData.items.length === 0) {
      setError('Completa cliente e items');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await axios.post(`${API_BASE}/invoices/create`, formData);
      
      setSuccess(`✅ Factura #${response.data.fiscal_number} creada`);
      setFormData({
        client_name: '',
        client_id: '',
        payment_method: 'efectivo',
        items: []
      });

      setTimeout(() => {
        setSuccess(null);
        onClose?.();
      }, 1500);
    } catch (err) {
      setError(`❌ Error: ${err.response?.data?.error || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (initialItems && initialItems.length > 0) {
      setFormData(prev => ({ ...prev, items: initialItems }));
    }
  }, [initialItems]);

  const { subtotal, tax, total } = calculateTotals();

  return (
    <div className="invoice-form">
      <h2>Crear Nueva Factura</h2>

      <form onSubmit={handleSubmit}>
        {/* Cliente */}
        <section className="form-section">
          <h3>Datos del Cliente</h3>
          <div className="form-row">
            <input
              type="text"
              placeholder="Nombre del cliente"
              value={formData.client_name}
              onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="NIT/DUI (opcional)"
              value={formData.client_id}
              onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
            />
          </div>
        </section>

        {/* Items */}
        <section className="form-section">
          <h3>Productos</h3>

          <div className="item-input">
            <input
              type="text"
              placeholder="SKU"
              value={newItem.sku}
              onChange={(e) => setNewItem({ ...newItem, sku: e.target.value })}
            />
            <input
              type="text"
              placeholder="Nombre del producto"
              value={newItem.product_name}
              onChange={(e) => setNewItem({ ...newItem, product_name: e.target.value })}
            />
            <input
              type="text"
              placeholder="Talla (ej: M, L)"
              value={newItem.size}
              onChange={(e) => setNewItem({ ...newItem, size: e.target.value })}
            />
            <input
              type="text"
              placeholder="Color"
              value={newItem.color}
              onChange={(e) => setNewItem({ ...newItem, color: e.target.value })}
            />
            <input
              type="number"
              placeholder="Precio"
              step="0.01"
              value={newItem.unit_price}
              onChange={(e) => setNewItem({ ...newItem, unit_price: e.target.value })}
            />
            <input
              type="number"
              placeholder="Cantidad"
              min="1"
              value={newItem.quantity}
              onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) })}
            />
            <button type="button" onClick={handleAddItem} className="btn-add">
              Agregar
            </button>
          </div>

          {formData.items.length > 0 && (
            <table className="items-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Talla</th>
                  <th>Color</th>
                  <th>Precio</th>
                  <th>Cant.</th>
                  <th>Subtotal</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {formData.items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.product_name}</td>
                    <td>{item.size || '-'}</td>
                    <td>{item.color || '-'}</td>
                    <td>${item.unit_price.toFixed(2)}</td>
                    <td>{item.quantity}</td>
                    <td>${(item.unit_price * item.quantity).toFixed(2)}</td>
                    <td>
                      <button 
                        type="button" 
                        onClick={() => handleRemoveItem(index)}
                        className="btn-remove"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Resumen */}
        {formData.items.length > 0 && (
          <section className="form-section summary">
            <div className="summary-row">
              <span>Subtotal:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>IVA (13%):</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div className="summary-row total">
              <span>TOTAL:</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </section>
        )}

        {/* Método de pago */}
        <section className="form-section">
          <h3>Método de Pago</h3>
          <select
            value={formData.payment_method}
            onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
          >
            <option value="efectivo">Efectivo</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="transferencia">Transferencia</option>
            <option value="cheque">Cheque</option>
          </select>
        </section>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <button type="submit" className="btn-submit" disabled={loading || formData.items.length === 0}>
          {loading ? 'Procesando...' : '✅ Emitir Factura'}
        </button>
      </form>
    </div>
  );
}

export default InvoiceForm;
