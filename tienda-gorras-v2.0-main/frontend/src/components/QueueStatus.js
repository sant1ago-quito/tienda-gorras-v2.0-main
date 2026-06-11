import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE from '../api';
import './QueueStatus.css';

function QueueStatus() {
  const [queueItems, setQueueItems] = useState([]);
  const [stats, setStats] = useState({ pending: 0, sent: 0, errors: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQueueData();
    const interval = setInterval(fetchQueueData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchQueueData = async () => {
    try {
      const [queueRes, statsRes] = await Promise.all([
        axios.get(`${API_BASE}/queue`),
        axios.get(`${API_BASE}/queue/stats`)
      ]);
      setQueueItems(queueRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error cargando cola:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="queue-status">
      <h2>📤 Cola de Envío a Hacienda</h2>

      <div className="stats-grid">
        <div className="stat-card pending">
          <div className="stat-number">{stats.pending}</div>
          <div className="stat-label">Pendientes</div>
        </div>
        <div className="stat-card sent">
          <div className="stat-number">{stats.sent}</div>
          <div className="stat-label">Enviadas</div>
        </div>
        <div className="stat-card error">
          <div className="stat-number">{stats.errors}</div>
          <div className="stat-label">Errores</div>
        </div>
      </div>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : queueItems.length === 0 ? (
        <p className="empty">No hay facturas en cola</p>
      ) : (
        <div className="queue-items">
          {queueItems.map(item => (
            <div key={item.id} className={`queue-item status-${item.status.toLowerCase()}`}>
              <div className="item-header">
                <span className="fiscal-number">Factura #{item.fiscal_number}</span>
                <span className={`status-badge status-${item.status.toLowerCase()}`}>
                  {item.status === 'PENDIENTE' ? '⏳' : item.status === 'ENVIADA' ? '✅' : '❌'}
                  {' '}{item.status}
                </span>
              </div>
              <div className="item-body">
                <p><strong>Intentos:</strong> {item.retry_count || 0}/{process.env.REACT_APP_MAX_RETRIES || 5}</p>
                <p><strong>Creado:</strong> {new Date(item.created_at).toLocaleString()}</p>
                {item.last_retry_at && (
                  <p><strong>Último intento:</strong> {new Date(item.last_retry_at).toLocaleString()}</p>
                )}
                {item.error_message && (
                  <p className="error-msg"><strong>Error:</strong> {item.error_message}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={fetchQueueData} className="btn-refresh">
        🔄 Actualizar
      </button>
    </div>
  );
}

export default QueueStatus;
