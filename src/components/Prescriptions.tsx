import { useState } from 'react';
import type { Prescription, PrescriptionStatus } from '../types';
import { usePharmacy } from '../context/PharmacyContext';
import { formatDate, validatePrescription } from '../utils/helpers';
import './Prescriptions.css';

type StatusFilter = 'all' | PrescriptionStatus;

export function Prescriptions() {
  const { prescriptions, medicines, updatePrescriptionStatus } = usePharmacy();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Prescription | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  const filtered = prescriptions.filter((rx) => {
    const matchesStatus = statusFilter === 'all' || rx.status === statusFilter;
    const matchesSearch =
      rx.patientName.toLowerCase().includes(search.toLowerCase()) ||
      rx.doctorName.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const validation = selected ? validatePrescription(selected, medicines) : null;

  const handleVerify = (rx: Prescription) => {
    const result = validatePrescription(rx, medicines);
    if (!result.valid) return;
    updatePrescriptionStatus(rx.id, 'verified');
    setSelected({ ...rx, status: 'verified' });
  };

  const handleReject = () => {
    if (!selected) return;
    updatePrescriptionStatus(selected.id, 'rejected', rejectNotes || 'Rejected by pharmacist');
    setSelected({ ...selected, status: 'rejected', notes: rejectNotes });
    setShowRejectModal(false);
    setRejectNotes('');
  };

  const statusBadge = (status: PrescriptionStatus) => {
    const map = { pending: 'warning', verified: 'success', rejected: 'danger' } as const;
    return `badge badge-${map[status]}`;
  };

  const counts = {
    pending: prescriptions.filter((p) => p.status === 'pending').length,
    verified: prescriptions.filter((p) => p.status === 'verified').length,
    rejected: prescriptions.filter((p) => p.status === 'rejected').length,
  };

  return (
    <div className="prescriptions">
      <div className="page-header">
        <div>
          <h1>Prescription Verification</h1>
          <p>Review and verify patient prescriptions before dispensing</p>
        </div>
      </div>

      <div className="rx-summary">
        <div className="rx-summary-card">
          <span className="rx-count">{counts.pending}</span>
          <span>Pending</span>
        </div>
        <div className="rx-summary-card rx-summary-verified">
          <span className="rx-count">{counts.verified}</span>
          <span>Verified</span>
        </div>
        <div className="rx-summary-card rx-summary-rejected">
          <span className="rx-count">{counts.rejected}</span>
          <span>Rejected</span>
        </div>
      </div>

      <div className="prescriptions-layout">
        <div className="rx-list-panel card">
          <div className="rx-list-controls">
            <input
              className="search-input"
              placeholder="Search patient or doctor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <ul className="rx-prescription-list">
            {filtered.map((rx) => (
              <li
                key={rx.id}
                className={`rx-prescription-item ${selected?.id === rx.id ? 'active' : ''}`}
                onClick={() => setSelected(rx)}
              >
                <div className="rx-item-main">
                  <strong>{rx.patientName}</strong>
                  <span>{rx.doctorName}</span>
                </div>
                <div className="rx-item-meta">
                  <span>{formatDate(rx.date)}</span>
                  <span className={statusBadge(rx.status)}>{rx.status}</span>
                </div>
              </li>
            ))}
          </ul>
          {filtered.length === 0 && (
            <div className="empty-state">
              <p>No prescriptions found</p>
            </div>
          )}
        </div>

        <div className="rx-detail-panel card">
          {!selected ? (
            <div className="empty-state">
              <p>Select a prescription to review</p>
            </div>
          ) : (
            <>
              <div className="rx-detail-header">
                <div>
                  <h2>{selected.patientName}</h2>
                  <span>Age: {selected.patientAge} · {formatDate(selected.date)}</span>
                </div>
                <span className={statusBadge(selected.status)}>{selected.status}</span>
              </div>

              <div className="rx-detail-section">
                <h3>Doctor Information</h3>
                <div className="rx-info-grid">
                  <div>
                    <label>Doctor Name</label>
                    <span>{selected.doctorName}</span>
                  </div>
                  <div>
                    <label>License No</label>
                    <span>{selected.doctorLicense}</span>
                  </div>
                </div>
              </div>

              <div className="rx-detail-section">
                <h3>Prescribed Medicines</h3>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Dosage</th>
                        <th>Qty</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.items.map((item) => {
                        const med = medicines.find((m) => m.id === item.medicineId);
                        const inStock = med && med.stock >= item.quantity;
                        return (
                          <tr key={item.medicineId}>
                            <td><strong>{item.medicineName}</strong></td>
                            <td>{item.dosage}</td>
                            <td>{item.quantity}</td>
                            <td>
                              {med ? (
                                <span className={`badge badge-${inStock ? 'success' : 'danger'}`}>
                                  {med.stock} available
                                </span>
                              ) : (
                                <span className="badge badge-danger">Not found</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {validation && validation.issues.length > 0 && (
                <div className="rx-validation-issues">
                  <h4>Verification Issues</h4>
                  <ul>
                    {validation.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.notes && (
                <div className="rx-notes">
                  <label>Notes</label>
                  <p>{selected.notes}</p>
                </div>
              )}

              {selected.status === 'pending' && (
                <div className="rx-actions">
                  <button
                    className="btn btn-success"
                    disabled={!validation?.valid}
                    onClick={() => handleVerify(selected)}
                  >
                    Verify Prescription
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => setShowRejectModal(true)}
                  >
                    Reject
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showRejectModal && selected && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Reject Prescription</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Reason for Rejection</label>
                <textarea
                  rows={4}
                  value={rejectNotes}
                  onChange={(e) => setRejectNotes(e.target.value)}
                  placeholder="Enter reason for rejection..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleReject}>
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
