import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './LoginPage.css';

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Credenciales válidas solo para personal administrativo
  const users = {
    'cajero@test.com': { password: 'cajero123', role: 'cashier' },
    'admin@test.com': { password: 'admin123', role: 'admin' }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');

    // Validar credenciales
    if (users[email] && users[email].password === password) {
      const role = users[email].role;
      onLogin(role);
      
      if (role === 'cashier') {
        navigate('/cashier');
      } else if (role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } else {
      setError('Email o contraseña incorrectos');
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>👒 Tienda de Gorras</h1>
        <p>Acceso al Sistema</p>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ingresa tu email"
              required
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn">
            Ingresar
          </button>
        </form>

        <button 
          className="back-btn"
          onClick={() => navigate('/')}
        >
          ← Volver al Inicio
        </button>
      </div>
    </div>
  );
}

export default LoginPage;
