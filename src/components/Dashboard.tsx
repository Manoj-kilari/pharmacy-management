import type { View } from '../types';
import { usePharmacy } from '../context/PharmacyContext';
import { formatCurrency, formatDate } from '../utils/helpers';
import './Dashboard.css';

interface DashboardProps {
  onNavigate: (view: View) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { medicines, stockAlerts, prescriptions, salesSummary, bills } = usePharmacy();
  const pendingRx = prescriptions.filter((p) => p.status === 'pending');
  const criticalAlerts = stockAlerts.filter((a) => a.severity === 'critical');

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Overview of your pharmacy operations</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon stat-icon-primary">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-14L4 7m8 4v10M4 7v10l8 4" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="stat-label">Total Medicines</span>
            <span className="stat-value">{medicines.length}</span>
          </div>
        </div>

        <div className="stat-card stat-card-warning" onClick={() => onNavigate('alerts')}>
          <div className="stat-icon stat-icon-warning">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" strokeWidth="2" />
              <path d="M12 9v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <span className="stat-label">Stock Alerts</span>
            <span className="stat-value">{stockAlerts.length}</span>
            {criticalAlerts.length > 0 && (
              <span className="stat-sub">{criticalAlerts.length} critical</span>
            )}
          </div>
        </div>

        <div className="stat-card stat-card-info" onClick={() => onNavigate('prescriptions')}>
          <div className="stat-icon stat-icon-info">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2" />
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="stat-label">Pending Prescriptions</span>
            <span className="stat-value">{pendingRx.length}</span>
          </div>
        </div>

        <div className="stat-card stat-card-success" onClick={() => onNavigate('reports')}>
          <div className="stat-icon stat-icon-success">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <span className="stat-label">Total Revenue</span>
            <span className="stat-value">{formatCurrency(salesSummary.totalRevenue)}</span>
            <span className="stat-sub">{salesSummary.totalBills} bills</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card dashboard-section">
          <div className="section-header">
            <h3>Low Stock Medicines</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('alerts')}>
              View All
            </button>
          </div>
          {stockAlerts.length === 0 ? (
            <p className="section-empty">All medicines are adequately stocked</p>
          ) : (
            <ul className="alert-list">
              {stockAlerts.slice(0, 4).map(({ medicine, severity }) => (
                <li key={medicine.id} className={`alert-item alert-${severity}`}>
                  <div>
                    <strong>{medicine.name}</strong>
                    <span>{medicine.stock} left (min: {medicine.minStockLevel})</span>
                  </div>
                  <span className={`badge badge-${severity === 'critical' ? 'danger' : 'warning'}`}>
                    {severity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card dashboard-section">
          <div className="section-header">
            <h3>Pending Prescriptions</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('prescriptions')}>
              Verify
            </button>
          </div>
          {pendingRx.length === 0 ? (
            <p className="section-empty">No prescriptions awaiting verification</p>
          ) : (
            <ul className="rx-list">
              {pendingRx.slice(0, 4).map((rx) => (
                <li key={rx.id} className="rx-item">
                  <div>
                    <strong>{rx.patientName}</strong>
                    <span>{rx.doctorName} · {formatDate(rx.date)}</span>
                  </div>
                  <span className="badge badge-warning">pending</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card dashboard-section dashboard-section-wide">
          <div className="section-header">
            <h3>Recent Sales</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => onNavigate('reports')}>
              Full Report
            </button>
          </div>
          {bills.length === 0 ? (
            <p className="section-empty">No sales recorded yet</p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Payment</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[...bills].reverse().slice(0, 5).map((bill) => (
                    <tr key={bill.id}>
                      <td>{bill.billNo}</td>
                      <td>{bill.customerName}</td>
                      <td>{formatDate(bill.date)}</td>
                      <td><span className="badge badge-muted">{bill.paymentMethod}</span></td>
                      <td><strong>{formatCurrency(bill.total)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
