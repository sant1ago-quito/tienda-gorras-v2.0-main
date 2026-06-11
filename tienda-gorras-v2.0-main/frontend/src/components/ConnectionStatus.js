import React from 'react';
import './ConnectionStatus.css';

function ConnectionStatus({ isOnline }) {
  return (
    <div className={`connection-status ${isOnline ? 'online' : 'offline'}`}>
      <span className={`indicator ${isOnline ? 'online' : 'offline'}`}>
        {isOnline ? '🟢' : '🔴'}
      </span>
      <span className="text">
        {isOnline ? 'En línea' : 'Sin conexión'}
      </span>
    </div>
  );
}

export default ConnectionStatus;
