import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../../api';
import './ReportManager.css';

function ReportManager({ onLogout }) {
  const navigate = useNavigate();
  const [reportData, setReportData] = useState({
    totalProducts: 0,
    totalInvoices: 0,
    totalRevenue: 0,
    totalQuantitySold: 0,
    topProducts: [],
    invoices: []
  });

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      // Fetch productos
      const productsRes = await fetch(`${API_BASE}/products`);
      const products = await productsRes.json();

      // Fetch facturas
      const invoicesRes = await fetch(`${API_BASE}/invoices`);
      const invoices = await invoicesRes.json();

      // Calcular datos
      let totalRevenue = 0;
      let totalQuantitySold = 0;
      const productSales = {};

      invoices.forEach(invoice => {
        totalRevenue += invoice.total || 0;
        if (invoice.items) {
          invoice.items.forEach(item => {
            totalQuantitySold += item.quantity || 0;
            const productId = item.product_id;
            if (!productSales[productId]) {
              productSales[productId] = { quantity: 0, revenue: 0 };
            }
            productSales[productId].quantity += item.quantity || 0;
            productSales[productId].revenue += (item.unit_price * item.quantity) || 0;
          });
        }
      });

      // Top 5 productos
      const topProducts = Object.entries(productSales)
        .map(([productId, sales]) => {
          const product = products.find(p => p.id === parseInt(productId));
          return {
            id: productId,
            name: product?.name || 'Producto Desconocido',
            quantity: sales.quantity,
            revenue: sales.revenue
          };
        })
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      setReportData({
        totalProducts: products.length,
        totalInvoices: invoices.length,
        totalRevenue,
        totalQuantitySold,
        topProducts,
        invoices
      });
    } catch (err) {
      console.error('Error fetching report data:', err);
    }
  };

  const handleLogout = () => {
    onLogout?.();
    navigate('/');
  };

  const downloadCSV = () => {
    const csv = [
      ['Reporte de Ventas', new Date().toLocaleDateString()],
      [],
      ['Total de Productos', reportData.totalProducts],
      ['Total de Facturas', reportData.totalInvoices],
      ['Ingresos Totales', `$${reportData.totalRevenue.toFixed(2)}`],
      ['Cantidad Total Vendida', reportData.totalQuantitySold],
      [],
      ['Top 5 Productos Vendidos'],
      ['Nombre', 'Cantidad Vendida', 'Ingresos'],
      ...reportData.topProducts.map(p => [p.name, p.quantity, `$${p.revenue.toFixed(2)}`])
    ]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-ventas-${new Date().getTime()}.csv`;
    a.click();
  };

  return (
    <div className="report-manager">
      <div className="report-header">
        <div className="report-header-left">
          <button className="btn-back" onClick={() => navigate('/admin')}>← Regresar</button>
          <h1>📊 Reportes y Estadísticas</h1>
        </div>
        <div className="report-header-right">
          <button className="btn-download" onClick={downloadCSV}>⬇️ Descargar CSV</button>
          <button className="btn-logout" onClick={handleLogout}>Salir</button>
        </div>
      </div>

      <div className="report-content">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div className="stat-info">
              <h3>Total de Productos</h3>
              <p className="stat-value">{reportData.totalProducts}</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📄</div>
            <div className="stat-info">
              <h3>Total de Facturas</h3>
              <p className="stat-value">{reportData.totalInvoices}</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-info">
              <h3>Ingresos Totales</h3>
              <p className="stat-value">${reportData.totalRevenue.toFixed(2)}</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📈</div>
            <div className="stat-info">
              <h3>Cantidad Vendida</h3>
              <p className="stat-value">{reportData.totalQuantitySold}</p>
            </div>
          </div>
        </div>

        <div className="top-products">
          <h2>🏆 Top 5 Productos Más Vendidos</h2>
          <table className="products-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad Vendida</th>
                <th>Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {reportData.topProducts.length > 0 ? (
                reportData.topProducts.map((product, idx) => (
                  <tr key={idx}>
                    <td>{product.name}</td>
                    <td className="quantity">{product.quantity}</td>
                    <td className="revenue">${product.revenue.toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" style={{ textAlign: 'center', color: '#999' }}>
                    Sin datos aún
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ReportManager;
