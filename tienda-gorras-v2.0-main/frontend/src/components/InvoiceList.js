import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE from '../api';
import './InvoiceList.css';

function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('PENDIENTE');

  useEffect(() => {
    fetchInvoices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/invoices?state=${filter}`);
      setInvoices(response.data);
    } catch (error) {
      console.error('Error cargando facturas:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async (invoiceId) => {
    try {
      const response = await axios.get(
        `${API_BASE}/invoices/${invoiceId}/pdf`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `factura-${invoiceId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentElement.removeChild(link);
    } catch (error) {
      console.error('Error descargando PDF:', error);
    }
  };

  return (
    <div className="invoice-list">
      <h2>Historial de Facturas</h2>

      <div className="filter-buttons">
        {['PENDIENTE', 'ENVIADA', 'ERROR'].map(state => (
          <button
            key={state}
            className={`filter-btn ${filter === state ? 'active' : ''}`}
            onClick={() => setFilter(state)}
          >
            {state === 'PENDIENTE' ? '⏳' : state === 'ENVIADA' ? '✅' : '❌'} {state}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : invoices.length === 0 ? (
        <p className="empty">No hay facturas con estado {filter}</p>
      ) : (
        <table className="invoices-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Cliente</th>
              <th>Fecha</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map(invoice => (
              <tr key={invoice.id}>
                <td className="number">{invoice.fiscal_number}</td>
                <td>{invoice.client_name}</td>
                <td>{new Date(invoice.issued_at).toLocaleString()}</td>
                <td className="amount">${invoice.total.toFixed(2)}</td>
                <td>
                  <span className={`state state-${invoice.state.toLowerCase()}`}>
                    {invoice.state === 'PENDIENTE' ? '⏳' : invoice.state === 'ENVIADA' ? '✅' : '❌'}
                    {' '}{invoice.state}
                  </span>
                </td>
                <td>
                  <button
                    className="btn-pdf"
                    onClick={() => downloadPDF(invoice.id)}
                    title="Descargar PDF"
                  >
                    📥 PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default InvoiceList;
