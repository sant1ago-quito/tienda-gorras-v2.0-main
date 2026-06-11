import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE from '../api';
import './InventoryManager.css';

function InventoryManager() {
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    category: 'gorra',
    unit_price: '',
    stock: 0,
    min_stock: 5
  });
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/inventory/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error cargando productos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();

    if (!newProduct.sku || !newProduct.name || !newProduct.unit_price) {
      alert('Completa los campos requeridos');
      return;
    }

    try {
      await axios.post(`${API_BASE}/inventory/products`, {
        ...newProduct,
        unit_price: parseFloat(newProduct.unit_price)
      });

      setSuccess('✅ Producto agregado');
      setNewProduct({
        sku: '',
        name: '',
        category: 'gorra',
        unit_price: '',
        stock: 0,
        min_stock: 5
      });

      fetchProducts();
      setTimeout(() => setSuccess(null), 2000);
    } catch (error) {
      alert('Error: ' + error.response?.data?.error);
    }
  };

  return (
    <div className="inventory-manager">
      <h2>📦 Gestión de Inventario</h2>

      <form onSubmit={handleAddProduct} className="product-form">
        <h3>Agregar Nuevo Producto</h3>
        <div className="form-grid">
          <input
            type="text"
            placeholder="SKU"
            value={newProduct.sku}
            onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Nombre del producto"
            value={newProduct.name}
            onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
            required
          />
          <select
            value={newProduct.category}
            onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
          >
            <option value="gorra">👒 Gorra</option>
            <option value="ropa">👕 Ropa</option>
            <option value="accesorios">🎒 Accesorios</option>
          </select>
          <input
            type="number"
            placeholder="Precio ($)"
            step="0.01"
            value={newProduct.unit_price}
            onChange={(e) => setNewProduct({ ...newProduct, unit_price: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Stock inicial"
            value={newProduct.stock}
            onChange={(e) => setNewProduct({ ...newProduct, stock: parseInt(e.target.value) })}
          />
          <input
            type="number"
            placeholder="Stock mínimo"
            value={newProduct.min_stock}
            onChange={(e) => setNewProduct({ ...newProduct, min_stock: parseInt(e.target.value) })}
          />
        </div>
        <button type="submit" className="btn-add-product">➕ Agregar Producto</button>
      </form>

      {success && <div className="alert success">{success}</div>}

      <div className="products-section">
        <h3>Productos en Stock</h3>
        {loading ? (
          <p className="loading">Cargando...</p>
        ) : products.length === 0 ? (
          <p className="empty">No hay productos</p>
        ) : (
          <table className="products-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Mínimo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {products.map(product => (
                <tr key={product.id}>
                  <td>{product.sku}</td>
                  <td>{product.name}</td>
                  <td>{product.category === 'gorra' ? '👒' : product.category === 'ropa' ? '👕' : '🎒'} {product.category}</td>
                  <td>${product.unit_price.toFixed(2)}</td>
                  <td className="stock">{product.stock}</td>
                  <td>{product.min_stock}</td>
                  <td>
                    <span className={`badge ${product.stock < product.min_stock ? 'low' : 'ok'}`}>
                      {product.stock < product.min_stock ? '⚠️ Bajo' : '✅ OK'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default InventoryManager;
