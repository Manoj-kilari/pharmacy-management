import { useState } from 'react';
import type { BillItem, PaymentMethod } from '../types';
import { usePharmacy } from '../context/PharmacyContext';
import { formatCurrency, formatDate } from '../utils/helpers';
import './Billing.css';

interface CartItem extends BillItem {
  maxStock: number;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'upi', label: 'UPI' },
  { value: 'insurance', label: 'Insurance' },
];

export function Billing() {
  const { medicines, prescriptions, bills, createBill } = usePharmacy();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [prescriptionId, setPrescriptionId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedMedicineId, setSelectedMedicineId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [lastBill, setLastBill] = useState<ReturnType<typeof createBill>>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  const verifiedPrescriptions = prescriptions.filter((p) => p.status === 'verified');
  const availableMedicines = medicines.filter((m) => m.stock > 0);

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax - discount;

  const loadFromPrescription = (rxId: string) => {
    const rx = prescriptions.find((p) => p.id === rxId);
    if (!rx) return;

    setCustomerName(rx.patientName);
    setPrescriptionId(rxId);

    const items: CartItem[] = [];
    for (const item of rx.items) {
      const med = medicines.find((m) => m.id === item.medicineId);
      if (med && med.stock >= item.quantity) {
        items.push({
          medicineId: med.id,
          medicineName: med.name,
          quantity: item.quantity,
          unitPrice: med.price,
          total: med.price * item.quantity,
          maxStock: med.stock,
        });
      }
    }
    setCart(items);
    setError('');
  };

  const addToCart = () => {
    if (!selectedMedicineId) return;
    const med = medicines.find((m) => m.id === selectedMedicineId);
    if (!med) return;

    if (quantity > med.stock) {
      setError(`Only ${med.stock} units available for ${med.name}`);
      return;
    }

    const existing = cart.find((c) => c.medicineId === med.id);
    const newQty = (existing?.quantity ?? 0) + quantity;

    if (newQty > med.stock) {
      setError(`Only ${med.stock} units available for ${med.name}`);
      return;
    }

    if (existing) {
      setCart(
        cart.map((c) =>
          c.medicineId === med.id
            ? {
                ...c,
                quantity: newQty,
                total: newQty * med.price,
                maxStock: med.stock,
              }
            : c
        )
      );
    } else {
      setCart([
        ...cart,
        {
          medicineId: med.id,
          medicineName: med.name,
          quantity,
          unitPrice: med.price,
          total: quantity * med.price,
          maxStock: med.stock,
        },
      ]);
    }

    setSelectedMedicineId('');
    setQuantity(1);
    setError('');
  };

  const updateCartQty = (medicineId: string, qty: number) => {
    const item = cart.find((c) => c.medicineId === medicineId);
    if (!item) return;

    if (qty <= 0) {
      setCart(cart.filter((c) => c.medicineId !== medicineId));
      return;
    }

    if (qty > item.maxStock) {
      setError(`Only ${item.maxStock} units available`);
      return;
    }

    setCart(
      cart.map((c) =>
        c.medicineId === medicineId
          ? { ...c, quantity: qty, total: qty * c.unitPrice }
          : c
      )
    );
    setError('');
  };

  const handleGenerateBill = () => {
    if (!customerName.trim()) {
      setError('Customer name is required');
      return;
    }
    if (cart.length === 0) {
      setError('Add at least one medicine to the bill');
      return;
    }

    const bill = createBill({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items: cart.map(({ medicineId, medicineName, quantity, unitPrice, total }) => ({
        medicineId,
        medicineName,
        quantity,
        unitPrice,
        total,
      })),
      prescriptionId: prescriptionId || undefined,
      discount,
      paymentMethod,
    });

    if (!bill) {
      setError('Failed to create bill — check stock availability');
      return;
    }

    setLastBill(bill);
    setShowReceipt(true);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setPrescriptionId('');
    setDiscount(0);
    setError('');
  };

  return (
    <div className="billing">
      <div className="page-header">
        <div>
          <h1>Billing</h1>
          <p>Create bills and process medicine sales</p>
        </div>
      </div>

      <div className="billing-layout">
        <div className="billing-form card">
          <h3>New Bill</h3>

          {verifiedPrescriptions.length > 0 && (
            <div className="form-group">
              <label>Load from Verified Prescription</label>
              <select
                value={prescriptionId}
                onChange={(e) => {
                  const id = e.target.value;
                  setPrescriptionId(id);
                  if (id) loadFromPrescription(id);
                }}
              >
                <option value="">Walk-in (no prescription)</option>
                {verifiedPrescriptions.map((rx) => (
                  <option key={rx.id} value={rx.id}>
                    {rx.patientName} — {formatDate(rx.date)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-grid">
            <div className="form-group">
              <label>Customer Name</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
              />
            </div>
            <div className="form-group">
              <label>Phone (optional)</label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile"
              />
            </div>
          </div>

          <div className="add-item-row">
            <div className="form-group add-item-select">
              <label>Add Medicine</label>
              <select
                value={selectedMedicineId}
                onChange={(e) => setSelectedMedicineId(e.target.value)}
              >
                <option value="">Select medicine...</option>
                {availableMedicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {formatCurrency(m.price)} ({m.stock} in stock)
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group add-item-qty">
              <label>Qty</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, +e.target.value))}
              />
            </div>
            <button className="btn btn-primary add-item-btn" onClick={addToCart}>
              Add
            </button>
          </div>

          {cart.length > 0 && (
            <div className="cart-table">
              <table>
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.medicineId}>
                      <td>{item.medicineName}</td>
                      <td>{formatCurrency(item.unitPrice)}</td>
                      <td>
                        <input
                          type="number"
                          className="qty-input"
                          min="1"
                          max={item.maxStock}
                          value={item.quantity}
                          onChange={(e) => updateCartQty(item.medicineId, +e.target.value)}
                        />
                      </td>
                      <td><strong>{formatCurrency(item.total)}</strong></td>
                      <td>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => updateCartQty(item.medicineId, 0)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="form-grid billing-options">
            <div className="form-group">
              <label>Discount (₹)</label>
              <input
                type="number"
                min="0"
                max={subtotal}
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, +e.target.value))}
              />
            </div>
            <div className="form-group">
              <label>Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bill-summary">
            <div className="bill-summary-row">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="bill-summary-row">
              <span>Tax (5%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="bill-summary-row">
              <span>Discount</span>
              <span>-{formatCurrency(discount)}</span>
            </div>
            <div className="bill-summary-row bill-total">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          {error && <p className="billing-error">{error}</p>}

          <button
            className="btn btn-primary btn-generate"
            onClick={handleGenerateBill}
            disabled={cart.length === 0}
          >
            Generate Bill
          </button>
        </div>

        <div className="recent-bills card">
          <h3>Recent Bills</h3>
          {bills.length === 0 ? (
            <div className="empty-state">
              <p>No bills generated yet</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Bill No</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[...bills].reverse().slice(0, 8).map((bill) => (
                    <tr key={bill.id}>
                      <td>{bill.billNo}</td>
                      <td>{bill.customerName}</td>
                      <td>{formatDate(bill.date)}</td>
                      <td><strong>{formatCurrency(bill.total)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showReceipt && lastBill && (
        <div className="modal-overlay" onClick={() => setShowReceipt(false)}>
          <div className="modal receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Bill Generated</h2>
              <button className="modal-close" onClick={() => setShowReceipt(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="modal-body receipt-body">
              <div className="receipt-header">
                <strong>PharmaCare</strong>
                <span>{lastBill.billNo}</span>
                <span>{formatDate(lastBill.date)}</span>
              </div>
              <p className="receipt-customer">
                {lastBill.customerName}
                {lastBill.customerPhone && ` · ${lastBill.customerPhone}`}
              </p>
              <div className="receipt-items">
                {lastBill.items.map((item) => (
                  <div key={item.medicineId} className="receipt-item">
                    <span>{item.medicineName} × {item.quantity}</span>
                    <span>{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>
              <div className="bill-summary">
                <div className="bill-summary-row">
                  <span>Subtotal</span>
                  <span>{formatCurrency(lastBill.subtotal)}</span>
                </div>
                <div className="bill-summary-row">
                  <span>Tax</span>
                  <span>{formatCurrency(lastBill.tax)}</span>
                </div>
                {lastBill.discount > 0 && (
                  <div className="bill-summary-row">
                    <span>Discount</span>
                    <span>-{formatCurrency(lastBill.discount)}</span>
                  </div>
                )}
                <div className="bill-summary-row bill-total">
                  <span>Total Paid</span>
                  <span>{formatCurrency(lastBill.total)}</span>
                </div>
              </div>
              <p className="receipt-payment">
                Paid via <strong>{lastBill.paymentMethod.toUpperCase()}</strong>
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setShowReceipt(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
