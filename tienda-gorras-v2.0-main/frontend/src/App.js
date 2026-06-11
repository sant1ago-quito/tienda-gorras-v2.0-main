import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import BCDLogo from './BCDLogo.png';

// Vistas
import Home from './views/Home_new';
import ClientStore from './views/Client/ClientStore';
import CashierDashboard from './views/Cashier/CashierDashboard';
import AdminDashboard from './views/Admin/AdminDashboard';
import ProductManager from './views/Admin/ProductManager';
import ReportManager from './views/Admin/ReportManager';
import OrderManager from './views/Admin/OrderManager';
import LoginPage from './components/LoginPage';

function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);

  const handleLogin = (role) => {
    setUser({ id: 1, email: 'user@test.com' });
    setUserRole(role);
  };

  const handleLogout = () => {
    setUser(null);
    setUserRole(null);
  };

  return (
    <div className="app-layout">
      <Routes>
        {/* Home */}
        <Route path="/" element={<Home />} />

        {/* Cliente: Tienda */}
        <Route path="/cliente" element={<ClientStore />} />
        
        {/* Login */}
        <Route 
          path="/login" 
          element={<LoginPage onLogin={handleLogin} />} 
        />

        {/* Cashier */}
        <Route 
          path="/cashier" 
          element={<CashierDashboard onLogout={handleLogout} />} 
        />

        {/* Admin */}
        <Route 
          path="/admin" 
          element={<AdminDashboard onLogout={handleLogout} />} 
        />

        {/* Admin - Gestión de Productos */}
        <Route 
          path="/admin/products" 
          element={<ProductManager onLogout={handleLogout} />} 
        />

        {/* Admin - Reportes */}
        <Route 
          path="/admin/reports" 
          element={<ReportManager onLogout={handleLogout} />} 
        />

        {/* Admin - Pedidos */}
        <Route 
          path="/admin/orders" 
          element={<OrderManager onLogout={handleLogout} />} 
        />

        {/* Coleccion */}
        <Route path="/coleccion" element={<ClientStore />} />

        {/* Default */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <footer className="app-footer">
        <img src={BCDLogo} alt="Black Cat Dev" className="footer-logo" />
        <span>© Black Cat Dev</span>
      </footer>
    </div>
  );
}

export default App;
