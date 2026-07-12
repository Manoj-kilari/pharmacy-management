import type { Medicine, Bill, Prescription, StockAlert, SalesSummary } from '../types';

export function formatCurrency(amount: number): string {
  const value = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `₹${value}`;
}

export function formatINR(amount: number, decimals = 2): string {
  const value = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
  return `₹${value}`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateBillNo(existingBills: Bill[]): string {
  const year = new Date().getFullYear();
  const count = existingBills.length + 1;
  return `PH-${year}-${String(count).padStart(4, '0')}`;
}

export function getStockAlerts(medicines: Medicine[]): StockAlert[] {
  return medicines
    .filter((m) => m.stock <= m.minStockLevel)
    .map((medicine): StockAlert => ({
      medicine,
      severity: medicine.stock <= medicine.minStockLevel * 0.25 ? 'critical' : 'low',
    }))
    .sort((a, b) => a.medicine.stock - b.medicine.stock);
}

export function isExpiringSoon(expiryDate: string, days = 90): boolean {
  const expiry = new Date(expiryDate);
  const now = new Date();
  const diff = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diff <= days && diff > 0;
}

export function isExpired(expiryDate: string): boolean {
  return new Date(expiryDate) < new Date();
}

export function computeSalesSummary(bills: Bill[]): SalesSummary {
  const totalRevenue = bills.reduce((sum, b) => sum + b.total, 0);
  const totalBills = bills.length;
  const averageBillValue = totalBills > 0 ? totalRevenue / totalBills : 0;

  const medicineMap = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const bill of bills) {
    for (const item of bill.items) {
      const existing = medicineMap.get(item.medicineId);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.total;
      } else {
        medicineMap.set(item.medicineId, {
          name: item.medicineName,
          quantity: item.quantity,
          revenue: item.total,
        });
      }
    }
  }

  const topMedicines = [...medicineMap.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const dailyMap = new Map<string, { revenue: number; bills: number }>();
  for (const bill of bills) {
    const existing = dailyMap.get(bill.date);
    if (existing) {
      existing.revenue += bill.total;
      existing.bills += 1;
    } else {
      dailyMap.set(bill.date, { revenue: bill.total, bills: 1 });
    }
  }

  const dailySales = [...dailyMap.entries()]
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const paymentBreakdown: Record<string, number> = {
    cash: 0,
    card: 0,
    upi: 0,
    insurance: 0,
  };
  for (const bill of bills) {
    paymentBreakdown[bill.paymentMethod] += bill.total;
  }

  return {
    totalRevenue,
    totalBills,
    averageBillValue,
    topMedicines,
    dailySales,
    paymentBreakdown: paymentBreakdown as SalesSummary['paymentBreakdown'],
  };
}

export function validatePrescription(
  prescription: Prescription,
  medicines: Medicine[]
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];

  if (!prescription.doctorLicense || prescription.doctorLicense.length < 5) {
    issues.push('Invalid or missing doctor license number');
  }

  if (prescription.items.length === 0) {
    issues.push('Prescription has no medicines listed');
  }

  for (const item of prescription.items) {
    const medicine = medicines.find((m) => m.id === item.medicineId);
    if (!medicine) {
      issues.push(`Medicine "${item.medicineName}" not found in inventory`);
      continue;
    }
    if (medicine.stock < item.quantity) {
      issues.push(`Insufficient stock for ${item.medicineName} (need ${item.quantity}, have ${medicine.stock})`);
    }
    if (isExpired(medicine.expiryDate)) {
      issues.push(`${item.medicineName} has expired`);
    }
  }

  return { valid: issues.length === 0, issues };
}

export function exportBillsToCSV(bills: Bill[]): void {
  const headers = ['Bill No', 'Date', 'Customer', 'Items', 'Subtotal', 'Tax', 'Discount', 'Total', 'Payment'];
  const rows = bills.map((b) => [
    b.billNo,
    b.date,
    b.customerName,
    b.items.map((i) => `${i.medicineName} x${i.quantity}`).join('; '),
    formatINR(b.subtotal),
    formatINR(b.tax),
    formatINR(b.discount),
    formatINR(b.total),
    b.paymentMethod,
  ]);

  const csv = [headers, ...rows].map((row) => row.map((c) => `"${c}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
