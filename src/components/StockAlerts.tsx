import { usePharmacy } from '../context/PharmacyContext';
import { formatDate, isExpiringSoon, isExpired } from '../utils/helpers';
import './StockAlerts.css';

export function StockAlerts() {
  const { stockAlerts, medicines, updateMedicine } = usePharmacy();

  const expiringSoon = medicines.filter(
    (m) => isExpiringSoon(m.expiryDate) && !isExpired(m.expiryDate)
  );
  const expired = medicines.filter((m) => isExpired(m.expiryDate));

  const handleRestock = (id: string, currentStock: number) => {
    const amount = prompt('Enter restock quantity:', '50');
    if (amount && !isNaN(+amount)) {
      updateMedicine(id, { stock: currentStock + +amount });
    }
  };

  return (
    <div className="stock-alerts">
      <div className="page-header">
        <h1>Stock Alerts</h1>
        <p>Monitor low stock, expiring, and expired medicines</p>
      </div>

      <div className="alert-summary">
        <div className="alert-summary-card alert-summary-critical">
          <span className="alert-count">{stockAlerts.filter((a) => a.severity === 'critical').length}</span>
          <span>Critical Stock</span>
        </div>
        <div className="alert-summary-card alert-summary-low">
          <span className="alert-count">{stockAlerts.filter((a) => a.severity === 'low').length}</span>
          <span>Low Stock</span>
        </div>
        <div className="alert-summary-card alert-summary-expiring">
          <span className="alert-count">{expiringSoon.length}</span>
          <span>Expiring Soon</span>
        </div>
        <div className="alert-summary-card alert-summary-expired">
          <span className="alert-count">{expired.length}</span>
          <span>Expired</span>
        </div>
      </div>

      <div className="alerts-sections">
        <section className="card alerts-section">
          <h3>Low Stock Alerts</h3>
          {stockAlerts.length === 0 ? (
            <p className="section-empty">All medicines are above minimum stock levels</p>
          ) : (
            <div className="alert-cards">
              {stockAlerts.map(({ medicine, severity }) => (
                <div key={medicine.id} className={`alert-card alert-card-${severity}`}>
                  <div className="alert-card-header">
                    <div>
                      <strong>{medicine.name}</strong>
                      <span>{medicine.manufacturer} · {medicine.batchNo}</span>
                    </div>
                    <span className={`badge badge-${severity === 'critical' ? 'danger' : 'warning'}`}>
                      {severity}
                    </span>
                  </div>
                  <div className="alert-card-body">
                    <div className="stock-bar">
                      <div
                        className="stock-bar-fill"
                        style={{ width: `${Math.min(100, (medicine.stock / medicine.minStockLevel) * 100)}%` }}
                      />
                    </div>
                    <div className="stock-info">
                      <span>Current: <strong>{medicine.stock}</strong></span>
                      <span>Minimum: <strong>{medicine.minStockLevel}</strong></span>
                      <span>Needed: <strong>{Math.max(0, medicine.minStockLevel - medicine.stock)}</strong></span>
                    </div>
                  </div>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => handleRestock(medicine.id, medicine.stock)}
                  >
                    Restock
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {(expiringSoon.length > 0 || expired.length > 0) && (
          <section className="card alerts-section">
            <h3>Expiry Alerts</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Batch</th>
                    <th>Expiry Date</th>
                    <th>Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...expired, ...expiringSoon].map((m) => (
                    <tr key={m.id}>
                      <td><strong>{m.name}</strong></td>
                      <td>{m.batchNo}</td>
                      <td>{formatDate(m.expiryDate)}</td>
                      <td>{m.stock}</td>
                      <td>
                        <span className={`badge badge-${isExpired(m.expiryDate) ? 'danger' : 'warning'}`}>
                          {isExpired(m.expiryDate) ? 'Expired' : 'Expiring Soon'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
