import { useState } from 'react';
import type { Medicine, MedicineCategory } from '../types';
import { usePharmacy } from '../context/PharmacyContext';
import { formatCurrency, formatDate, isExpiringSoon, isExpired } from '../utils/helpers';
import './Inventory.css';

const CATEGORIES: MedicineCategory[] = [
  'Antibiotic', 'Analgesic', 'Antihistamine', 'Vitamin', 'Cardiovascular', 'Diabetes', 'Other',
];

const emptyForm = {
  name: '',
  category: 'Other' as MedicineCategory,
  manufacturer: '',
  batchNo: '',
  expiryDate: '',
  price: 0,
  stock: 0,
  minStockLevel: 10,
};

export function Inventory() {
  const { medicines, addMedicine, updateMedicine, deleteMedicine } = usePharmacy();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [form, setForm] = useState(emptyForm);

  const filtered = medicines.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.manufacturer.toLowerCase().includes(search.toLowerCase()) ||
      m.batchNo.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || m.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (medicine: Medicine) => {
    setEditing(medicine);
    setForm({
      name: medicine.name,
      category: medicine.category,
      manufacturer: medicine.manufacturer,
      batchNo: medicine.batchNo,
      expiryDate: medicine.expiryDate,
      price: medicine.price,
      stock: medicine.stock,
      minStockLevel: medicine.minStockLevel,
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateMedicine(editing.id, form);
    } else {
      addMedicine(form);
    }
    setShowModal(false);
  };

  const getStockBadge = (medicine: Medicine) => {
    if (medicine.stock <= medicine.minStockLevel * 0.25) return 'danger';
    if (medicine.stock <= medicine.minStockLevel) return 'warning';
    return 'success';
  };

  return (
    <div className="inventory">
      <div className="page-header">
        <div>
          <h1>Medicine Inventory</h1>
          <p>Manage stock levels, pricing, and medicine details</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Add Medicine
        </button>
      </div>

      <div className="inventory-controls">
        <input
          className="search-input"
          placeholder="Search medicines..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Category</th>
              <th>Batch</th>
              <th>Expiry</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id}>
                <td>
                  <strong>{m.name}</strong>
                  <span className="cell-sub">{m.manufacturer}</span>
                </td>
                <td><span className="badge badge-muted">{m.category}</span></td>
                <td>{m.batchNo}</td>
                <td>
                  <span className={isExpired(m.expiryDate) ? 'text-danger' : isExpiringSoon(m.expiryDate) ? 'text-warning' : ''}>
                    {formatDate(m.expiryDate)}
                  </span>
                </td>
                <td>{formatCurrency(m.price)}</td>
                <td>
                  <span className={`badge badge-${getStockBadge(m)}`}>
                    {m.stock} units
                  </span>
                </td>
                <td>
                  <div className="action-btns">
                    <button className="btn btn-sm btn-secondary" onClick={() => openEdit(m)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteMedicine(m.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="empty-state">
            <p>No medicines found</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit Medicine' : 'Add Medicine'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body form-grid">
                <div className="form-group">
                  <label>Medicine Name</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MedicineCategory })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Manufacturer</label>
                  <input required value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Batch No</label>
                  <input required value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Expiry Date</label>
                  <input type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Price (₹)</label>
                  <input type="number" required min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Stock Quantity</label>
                  <input type="number" required min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: +e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Min Stock Level</label>
                  <input type="number" required min="1" value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: +e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Save Changes' : 'Add Medicine'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
