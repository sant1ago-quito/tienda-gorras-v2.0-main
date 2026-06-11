import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../../api';
import './OrderManager.css';

function OrderManager({ onLogout }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const [filterState, setFilterState] = useState('');
  const [filterClient, setFilterClient] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Modal de cambio de estado
  const [showStateModal, setShowStateModal] = useState(false);
  const [newState, setNewState] = useState('');
  const [shippingNumber, setShippingNumber] = useState('');

  const ORDER_STATES = [
    { value: 'PENDIENTE', label: '⏳ Pendiente', color: '#f59e0b' },
    { value: 'PAGADO', label: '✓ Pagado', color: '#10b981' },
    { value: 'PREPARACION', label: '📦 En preparación', color: '#3b82f6' },
    { value: 'ENVIADO', label: '🚚 Enviado', color: '#8b5cf6' },
    { value: 'ENTREGADO', label: '✅ Entregado', color: '#06b6d4' },
    { value: 'CANCELADO', label: '✕ Cancelado', color: '#ef4444' }
  ];

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [orders, filterState, filterClient, filterStartDate, filterEndDate]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/invoices?limit=100`);
      const data = await res.json();
      setOrders(data || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...orders];

    if (filterState) {
      filtered = filtered.filter(o => o.state === filterState);
    }

    if (filterClient) {
      filtered = filtered.filter(o =>
        o.client_name.toLowerCase().includes(filterClient.toLowerCase())
      );
    }

    if (filterStartDate) {
      filtered = filtered.filter(o =>
        new Date(o.issued_at) >= new Date(filterStartDate)
      );
    }

    if (filterEndDate) {
      const endDate = new Date(filterEndDate);
      endDate.setHours(23, 59, 59);
      filtered = filtered.filter(o =>
        new Date(o.issued_at) <= endDate
      );
    }

    setFilteredOrders(filtered);
  };

  const openOrderDetail = async (order) => {
    try {
      const res = await fetch(`${API_BASE}/invoices/${order.id}`);
      const detail = await res.json();
      setSelectedOrder(detail);
      setShowModal(true);
    } catch (err) {
      console.error('Error fetching order detail:', err);
    }
  };

  const updateOrderState = async () => {
    if (!selectedOrder) return;

    try {
      const res = await fetch(`${API_BASE}/invoices/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: newState,
          shipping_number: shippingNumber || null
        })
      });

      if (res.ok) {
        await fetchOrders();
        setShowStateModal(false);
        setNewState('');
        setShippingNumber('');
        setShowModal(false);
      }
    } catch (err) {
      console.error('Error updating order:', err);
    }
  };

  const cancelOrder = async (orderId) => {
    if (!window.confirm('¿Cancelar este pedido?')) return;

    try {
      const res = await fetch(`${API_BASE}/invoices/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: 'CANCELADO' })
      });

      if (res.ok) {
        await fetchOrders();
        setShowModal(false);
      }
    } catch (err) {
      console.error('Error canceling order:', err);
    }
  };

  const handleLogout = () => {
    onLogout?.();
    navigate('/');
  };

  const getStateColor = (state) => {
    const s = ORDER_STATES.find(st => st.value === state);
    return s?.color || '#6b7280';
  };

  const getStateLabel = (state) => {
    const s = ORDER_STATES.find(st => st.value === state);
    return s?.label || state;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-SV', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="order-manager">
      <div className="manager-header">
        <div className="manager-header-left">
          <button className="btn-back" onClick={() => navigate('/admin')}>← Regresar</button>
          <h1>📋 Gestión de Pedidos</h1>
        </div>
        <div className="manager-header-right">
          <button className="btn-refresh" onClick={fetchOrders}>🔄 Actualizar</button>
          <button className="btn-logout" onClick={handleLogout}>Salir</button>
        </div>
      </div>

      {/* Filtros */}
      <div className="filters-section">
        <h3>Filtros</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label>Estado</label>
            <select value={filterState} onChange={(e) => setFilterState(e.target.value)}>
              <option value="">Todos</option>
              {ORDER_STATES.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label>Cliente</label>
            <input
              type="text"
              placeholder="Buscar por nombre..."
              value={filterClient}
              onChange={(e) => setFilterClient(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label>Desde</label>
            <input
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label>Hasta</label>
            <input
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tabla de pedidos */}
      <div className="orders-table-container">
        {loading ? (
          <p className="loading">Cargando pedidos...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="empty">No hay pedidos que coincidan con los filtros</p>
        ) : (
          <table className="orders-table">
            <thead>
              <tr>
                <th>ID Pedido</th>
                <th>Número Fiscal</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Método Pago</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(order => (
                <tr key={order.id}>
                  <td className="order-id">#{order.id}</td>
                  <td>{order.fiscal_number}</td>
                  <td>{order.client_name}</td>
                  <td className="date">{formatDate(order.issued_at)}</td>
                  <td className="total">${order.total.toFixed(2)}</td>
                  <td>
                    <span
                      className="state-badge"
                      style={{ backgroundColor: getStateColor(order.state) }}
                    >
                      {getStateLabel(order.state)}
                    </span>
                  </td>
                  <td>{order.payment_method}</td>
                  <td className="actions">
                    <button
                      className="btn-view"
                      onClick={() => openOrderDetail(order)}
                      title="Ver detalle"
                    >
                      👁️
                    </button>
                    <button
                      className="btn-edit"
                      onClick={() => {
                        setSelectedOrder(order);
                        setNewState(order.state);
                        setShowStateModal(true);
                      }}
                      title="Cambiar estado"
                    >
                      ✏️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal de detalle del pedido */}
      {showModal && selectedOrder && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Detalle del Pedido #{selectedOrder.id}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              <div className="order-info-grid">
                <div className="info-block">
                  <h4>Cliente</h4>
                  <p>{selectedOrder.client_name}</p>
                  {selectedOrder.client_id && <p className="text-muted">{selectedOrder.client_id}</p>}
                </div>
                <div className="info-block">
                  <h4>Fecha</h4>
                  <p>{formatDate(selectedOrder.issued_at)}</p>
                </div>
                <div className="info-block">
                  <h4>Número Fiscal</h4>
                  <p>{selectedOrder.fiscal_number}</p>
                </div>
                <div className="info-block">
                  <h4>Método Pago</h4>
                  <p>{selectedOrder.payment_method}</p>
                </div>
              </div>

              <h4 style={{ marginTop: '20px' }}>Productos</h4>
              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                <table className="items-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Talla</th>
                      <th>Color</th>
                      <th>Precio</th>
                      <th>Cantidad</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.product_name}</td>
                        <td>{item.size || '-'}</td>
                        <td>{item.color || '-'}</td>
                        <td>${item.unit_price.toFixed(2)}</td>
                        <td>{item.quantity}</td>
                        <td>${(item.unit_price * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-muted">Sin productos</p>
              )}

              <div className="order-summary" style={{ marginTop: '20px' }}>
                <div className="summary-row">
                  <span>Subtotal:</span>
                  <span>${selectedOrder.subtotal.toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span>IVA (13%):</span>
                  <span>${selectedOrder.tax_amount.toFixed(2)}</span>
                </div>
                {selectedOrder.discount_amount > 0 && (
                  <div className="summary-row">
                    <span>Descuento:</span>
                    <span>-${selectedOrder.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="summary-row total">
                  <span>TOTAL:</span>
                  <span>${selectedOrder.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  className="btn-state"
                  onClick={() => setShowStateModal(true)}
                >
                  ✏️ Cambiar Estado
                </button>
                <button
                  className="btn-cancel"
                  onClick={() => cancelOrder(selectedOrder.id)}
                  disabled={selectedOrder.state === 'CANCELADO'}
                >
                  ✕ Cancelar Pedido
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de cambio de estado */}
      {showStateModal && (
        <div className="modal-overlay" onClick={() => setShowStateModal(false)}>
          <div className="modal-state" onClick={(e) => e.stopPropagation()}>
            <h2>Cambiar Estado del Pedido</h2>
            
            <div className="state-grid">
              {ORDER_STATES.map(s => (
                <button
                  key={s.value}
                  className={`state-btn ${newState === s.value ? 'active' : ''}`}
                  style={newState === s.value ? { backgroundColor: s.color, color: 'white' } : {}}
                  onClick={() => setNewState(s.value)}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {newState === 'ENVIADO' && (
              <div className="shipping-input">
                <label>Número de Guía/Envío (opcional)</label>
                <input
                  type="text"
                  placeholder="Ej: 123456789"
                  value={shippingNumber}
                  onChange={(e) => setShippingNumber(e.target.value)}
                />
              </div>
            )}

            <div className="state-actions">
              <button className="btn-cancel" onClick={() => setShowStateModal(false)}>Cancelar</button>
              <button className="btn-save" onClick={updateOrderState}>Confirmar Cambio</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderManager;
