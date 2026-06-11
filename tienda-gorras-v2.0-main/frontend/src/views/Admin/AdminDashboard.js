import React from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

function AdminDashboard({ onLogout }) {
  const navigate = useNavigate();

  const handleLogoutClick = () => {
    onLogout();
    navigate('/login');
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <h1>⚙️ Panel Administrador</h1>
        <button className="logout-btn" onClick={handleLogoutClick}>Cerrar Sesión</button>
      </header>
      
      <main className="dashboard-content">
        <div className="dashboard-grid">
          <div className="dashboard-card" onClick={() => navigate('/admin/products')}>
            <div className="card-icon">📦</div>
            <h3>Gestión de Productos</h3>
            <p>Agregar, editar y eliminar productos</p>
          </div>

          <div className="dashboard-card" onClick={() => navigate('/admin/reports')}>
            <div className="card-icon">📊</div>
            <h3>Reportes</h3>
            <p>Ver estadísticas y reportes</p>
          </div>

          <div className="dashboard-card" onClick={() => navigate('/admin/orders')}>
            <div className="card-icon">🛒</div>
            <h3>Pedidos</h3>
            <p>Administrar pedidos de clientes</p>
          </div>

          <div className="dashboard-card">
            <div className="card-icon">👥</div>
            <h3>Usuarios</h3>
            <p>Gestionar usuarios del sistema</p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
