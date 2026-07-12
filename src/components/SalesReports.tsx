import { useState } from 'react';
import type { PaymentMethod } from '../types';
import { usePharmacy } from '../context/PharmacyContext';
import { formatCurrency, formatDate, exportBillsToCSV } from '../utils/helpers';
import './SalesReports.css';

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  upi: 'UPI',
  insurance: 'Insurance',
};

export function SalesReports() {
  const { bills, salesSummary } = usePharmacy();
  const [dateFilter, setDateFilter] = useState('all');

  const uniqueDates = [...new Set(bills.map((b) => b.date))].sort().reverse();

  const filteredBills =
    dateFilter === 'all' ? bills : bills.filter((b) => b.date === dateFilter);

  const maxDailyRevenue = Math.max(
    ...salesSummary.dailySales.map((d) => d.revenue),
    1
  );

  const maxPayment = Math.max(
    ...Object.values(salesSummary.paymentBreakdown),
    1
  );

  return (
    <div className="sales-reports">
      <div className="page-header">
        <div>
          <h1>Sales Reports</h1>
          <p>Revenue analytics and transaction history</p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => exportBillsToCSV(bills)}
          disabled={bills.length === 0}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Export CSV
        </button>
      </div>

      <div className="report-stats">
        <div className="report-stat-card">
          <span className="report-stat-label">Total Revenue</span>
          <span className="report-stat-value">{formatCurrency(salesSummary.totalRevenue)}</span>
        </div>
        <div className="report-stat-card">
          <span className="report-stat-label">Total Bills</span>
          <span className="report-stat-value">{salesSummary.totalBills}</span>
        </div>
        <div className="report-stat-card">
          <span className="report-stat-label">Average Bill</span>
          <span className="report-stat-value">{formatCurrency(salesSummary.averageBillValue)}</span>
        </div>
        <div className="report-stat-card">
          <span className="report-stat-label">Top Seller</span>
          <span className="report-stat-value report-stat-small">
            {salesSummary.topMedicines[0]?.name ?? '—'}
          </span>
        </div>
      </div>

      <div className="reports-grid">
        <section className="card report-section">
          <h3>Daily Sales</h3>
          {salesSummary.dailySales.length === 0 ? (
            <p className="section-empty">No sales data available</p>
          ) : (
            <div className="bar-chart">
              {salesSummary.dailySales.map((day) => (
                <div key={day.date} className="bar-chart-item">
                  <div className="bar-chart-bar-wrap">
                    <div
                      className="bar-chart-bar"
                      style={{ height: `${(day.revenue / maxDailyRevenue) * 100}%` }}
                      title={formatCurrency(day.revenue)}
                    />
                  </div>
                  <span className="bar-chart-label">{formatDate(day.date)}</span>
                  <span className="bar-chart-value">{formatCurrency(day.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card report-section">
          <h3>Payment Methods</h3>
          <div className="payment-breakdown">
            {(Object.entries(salesSummary.paymentBreakdown) as [PaymentMethod, number][]).map(
              ([method, amount]) => (
                <div key={method} className="payment-row">
                  <div className="payment-row-header">
                    <span>{PAYMENT_LABELS[method]}</span>
                    <span>{formatCurrency(amount)}</span>
                  </div>
                  <div className="payment-bar">
                    <div
                      className="payment-bar-fill"
                      style={{ width: `${(amount / maxPayment) * 100}%` }}
                    />
                  </div>
                </div>
              )
            )}
          </div>
        </section>

        <section className="card report-section">
          <h3>Top Selling Medicines</h3>
          {salesSummary.topMedicines.length === 0 ? (
            <p className="section-empty">No medicine sales yet</p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine</th>
                    <th>Qty Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {salesSummary.topMedicines.map((med, i) => (
                    <tr key={med.name}>
                      <td>{i + 1}</td>
                      <td><strong>{med.name}</strong></td>
                      <td>{med.quantity}</td>
                      <td><strong>{formatCurrency(med.revenue)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card report-section report-section-wide">
          <div className="section-header">
            <h3>Transaction History</h3>
            <select
              className="filter-select"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">All Dates</option>
              {uniqueDates.map((date) => (
                <option key={date} value={date}>{formatDate(date)}</option>
              ))}
            </select>
          </div>
          {filteredBills.length === 0 ? (
            <p className="section-empty">No transactions found</p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Items</th>
                    <th>Payment</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[...filteredBills].reverse().map((bill) => (
                    <tr key={bill.id}>
                      <td>{bill.billNo}</td>
                      <td>{bill.customerName}</td>
                      <td>{formatDate(bill.date)}</td>
                      <td>{bill.items.length} item{bill.items.length !== 1 ? 's' : ''}</td>
                      <td><span className="badge badge-muted">{bill.paymentMethod}</span></td>
                      <td><strong>{formatCurrency(bill.total)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
