import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../../api';
import './ProductManager.css';

function ProductManager({ onLogout }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    unit_price: '',
    stock: '',
    description: '',
    sizes: {}
  });

  const [sizeInput, setSizeInput] = useState('');
  const [sizeQty, setSizeQty] = useState('');

  const API_URL = `${API_BASE}/products`;

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error('Error fetching products:', err);
    }
  };

  const computeTotalStock = (sizesMap) => {
    return Object.values(sizesMap).reduce((sum, v) => sum + (Number(v) || 0), 0);
  };

  const openNewModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      category: '',
      unit_price: '',
      stock: '',
      description: '',
      sizes: {}
    });
    setSizeInput('');
    setSizeQty('');
    setImageFile(null);
    setImagePreview('');
    setShowModal(true);
  };

  const parseSizes = (sizesValue) => {
    if (!sizesValue) return {};
    if (typeof sizesValue === 'object' && !Array.isArray(sizesValue)) return sizesValue;
    try {
      const parsed = JSON.parse(sizesValue);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {}
    return {};
  };

  const openEditModal = (product) => {
    const sizesMap = parseSizes(product.sizes);
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      category: product.category || '',
      unit_price: product.unit_price || '',
      stock: computeTotalStock(sizesMap),
      description: product.description || '',
      sizes: sizesMap
    });
    setSizeInput('');
    setSizeQty('');
    setImageFile(null);
    setImagePreview(product.image_url || '');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setImageFile(null);
    setImagePreview('');
  };

  const handleInputChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const addSize = () => {
    const size = sizeInput.trim();
    const qty = parseInt(sizeQty, 10);
    if (!size || isNaN(qty) || qty <= 0) {
      alert('Ingresa talla y cantidad válida');
      return;
    }

    const maxStock = Number(formData.stock) || 0;
    const currentTotal = computeTotalStock(formData.sizes);

    if (currentTotal + qty > maxStock) {
      alert(`❌ No puedes exceder ${maxStock} unidades.\nActuel: ${currentTotal} + ${qty} = ${currentTotal + qty}`);
      return;
    }

    setFormData(prev => {
      const nextSizes = { ...prev.sizes, [size]: (prev.sizes[size] || 0) + qty };
      return { ...prev, sizes: nextSizes };
    });
    setSizeInput('');
    setSizeQty('');
  };

  const removeSize = (size) => {
    setFormData(prev => {
      const nextSizes = { ...prev.sizes };
      delete nextSizes[size];
      return { ...prev, sizes: nextSizes, stock: computeTotalStock(nextSizes) };
    });
  };

  const updateSizeQty = (size, qty) => {
    const num = Number(qty);
    if (Number.isNaN(num) || num < 0) return;

    const maxStock = Number(formData.stock) || 0;
    const currentTotal = computeTotalStock(formData.sizes);
    const oldQty = formData.sizes[size] || 0;
    const newTotal = currentTotal - oldQty + num;

    if (newTotal > maxStock) {
      alert(`❌ No puedes exceder ${maxStock} unidades.\nTotal: ${newTotal}`);
      return;
    }

    setFormData(prev => {
      const nextSizes = { ...prev.sizes, [size]: num };
      return { ...prev, sizes: nextSizes };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const body = new FormData();
    body.append('name', formData.name);
    body.append('category', formData.category);
    body.append('unit_price', formData.unit_price);
    body.append('stock', formData.stock);
    body.append('description', formData.description);
    body.append('sizes', JSON.stringify(formData.sizes));
    if (imageFile) body.append('image', imageFile);

    const url = editingProduct ? `${API_URL}/${editingProduct.id}` : API_URL;
    const method = editingProduct ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, { method, body });
      if (res.ok) {
        await fetchProducts();
        closeModal();
      }
    } catch (err) {
      console.error('Error saving product:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar producto?')) return;
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (res.ok) fetchProducts();
    } catch (err) {
      console.error('Error deleting product:', err);
    }
  };

  const handleLogout = () => {
    onLogout?.();
    navigate('/');
  };

  return (
    <div className="product-manager">
      <div className="manager-header">
        <div className="manager-header-left">
          <button className="btn-back" onClick={() => navigate('/admin')}>← Regresar</button>
          <h1>Gestión de Productos</h1>
        </div>
        <div className="manager-header-right">
          <button className="btn-add" onClick={openNewModal}>➕ Agregar Producto</button>
          <button className="btn-logout" onClick={handleLogout}>Salir</button>
        </div>
      </div>

      <div className="products-table">
        <table>
          <thead>
            <tr>
              <th>Imagen</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id}>
                <td>
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="product-thumb" />
                  ) : (
                    <div className="no-image">Sin imagen</div>
                  )}
                </td>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>${Number(p.unit_price || 0).toFixed(2)}</td>
                <td>{p.stock}</td>
                <td>
                  <button className="btn-edit" onClick={() => openEditModal(p)}>✏️</button>
                  <button className="btn-delete" onClick={() => handleDelete(p.id)}>🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h2>
              <button className="close-btn" onClick={closeModal}>✕</button>
            </div>

            <form onSubmit={handleSubmit} className="product-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Nombre *</label>
                  <input name="name" value={formData.name} onChange={handleInputChange} required />
                </div>
                <div className="form-group">
                  <label>Categoría *</label>
                  <input name="category" value={formData.category} onChange={handleInputChange} required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Precio *</label>
                  <input type="number" step="0.01" name="unit_price" value={formData.unit_price} onChange={handleInputChange} required />
                </div>
                <div className="form-group">
                  <label>Stock Total *</label>
                  <input type="number" name="stock" value={formData.stock} onChange={handleInputChange} required />
                </div>
              </div>

              <div className="form-group">
                <label>Descripción</label>
                <textarea name="description" value={formData.description} onChange={handleInputChange} rows="3" />
              </div>

              <div className="form-group">
                <label>Imagen</label>
                <input type="file" accept="image/*" onChange={handleImageChange} />
                {imagePreview && (
                  <div className="image-preview">
                    <img src={imagePreview} alt="preview" />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Tallas y Cantidades</label>
                <div className="size-input-row">
                  <input
                    type="text"
                    placeholder="Talla (Ej: S, M, L, 38)"
                    value={sizeInput}
                    onChange={(e) => setSizeInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSize())}
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Cantidad"
                    value={sizeQty}
                    onChange={(e) => setSizeQty(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSize())}
                  />
                  <button type="button" className="size-add-btn" onClick={addSize}>Agregar</button>
                </div>

                <div className="sizes-display">
                  {Object.entries(formData.sizes).length === 0 ? (
                    <p style={{ color: '#999', fontSize: '13px' }}>Agrega tallas arriba →</p>
                  ) : (
                    <>
                      <div style={{ marginBottom: '8px', fontSize: '12px', color: '#666' }}>
                        Total: {computeTotalStock(formData.sizes)} / {formData.stock}
                      </div>
                      <div className="sizes-chips">
                        {Object.entries(formData.sizes).map(([size, qty]) => (
                          <div key={size} className="size-chip-card">
                            <div className="size-chip-header">
                              <span className="size-chip-name">{size}</span>
                              <button
                                type="button"
                                className="size-chip-remove"
                                onClick={() => removeSize(size)}
                                title="Eliminar"
                              >
                                ✕
                              </button>
                            </div>
                            <div className="size-chip-qty-control">
                              <button
                                type="button"
                                onClick={() => updateSizeQty(size, qty - 1)}
                                className="qty-btn"
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min="0"
                                value={qty}
                                onChange={(e) => updateSizeQty(size, e.target.value)}
                                className="qty-input"
                              />
                              <button
                                type="button"
                                onClick={() => updateSizeQty(size, qty + 1)}
                                className="qty-btn"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-save">{editingProduct ? 'Actualizar' : 'Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductManager;