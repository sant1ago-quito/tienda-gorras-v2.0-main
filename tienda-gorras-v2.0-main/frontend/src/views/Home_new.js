import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home_new.css';

const Home = () => {
  const navigate = useNavigate();
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    const generateParticles = () => {
      const particleArray = [];
      for (let i = 0; i < 28; i++) {
        particleArray.push({
          id: i,
          left: Math.random() * 100,
          size: Math.random() * 4 + 2,
          duration: Math.random() * 15 + 15,
          delay: Math.random() * 5,
        });
      }
      setParticles(particleArray);
    };
    generateParticles();
  }, []);

  return (
    <div className="home-page">
      <div className="texture-bg"></div>
      <div className="gradient-bg"></div>

      <div className="particles">
        {particles.map((p) => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animation: `float-particle ${p.duration}s linear ${p.delay}s infinite`,
            }}
          />
        ))}
      </div>

      <button className="login-corner-btn" onClick={() => navigate('/login')}>
        Ingresar
      </button>

      <div className="container">
        <div className="header">
          <div className="header-badge">Drops Exclusivos</div>
        </div>

        <div className="cta-section">
          <div className="brand-title">
            <div className="logo-icon">
              <img src="/newlogo.png" alt="El Barbas Hats Logo" className="logo-img" />
            </div>
            <h1>APEX</h1>
            <div className="brand-subtitle">Tienda de Gorras</div>
          </div>

          <p className="tagline">
            Gorras premium de alta calidad y streetwear exclusivo. Descubre tu estilo perfecto.
          </p>

          <button className="explore-btn" onClick={() => navigate('/cliente')}>
            Explorar Coleccion
          </button>
        </div>

        <div className="features">
          <div className="feature-item">
            <div className="feature-icon">🚚</div>
            <span>Envio Gratis</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon">⭐</div>
            <span>100% Original</span>
          </div>
          <div className="feature-item">
            <div className="feature-icon">🔥</div>
            <span>Nuevos Drops</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
