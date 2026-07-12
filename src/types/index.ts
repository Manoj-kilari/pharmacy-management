export type MedicineCategory =
  | 'Antibiotic'
  | 'Analgesic'
  | 'Antihistamine'
  | 'Vitamin'
  | 'Cardiovascular'
  | 'Diabetes'
  | 'Other';

export interface Medicine {
  id: string;
  name: string;
  category: MedicineCategory;
  manufacturer: string;
  batchNo: string;
  expiryDate: string;
  price: number;
  stock: number;
  minStockLevel: number;
}

export type PrescriptionStatus = 'pending' | 'verified' | 'rejected';

export interface PrescriptionItem {
  medicineId: string;
  medicineName: string;
  dosage: string;
  quantity: number;
}

export interface Prescription {
  id: string;
  patientName: string;
  patientAge: number;
  doctorName: string;
  doctorLicense: string;
  date: string;
  items: PrescriptionItem[];
  status: PrescriptionStatus;
  notes?: string;
}

export type PaymentMethod = 'cash' | 'card' | 'upi' | 'insurance';

export interface BillItem {
  medicineId: string;
  medicineName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Bill {
  id: string;
  billNo: string;
  customerName: string;
  customerPhone: string;
  prescriptionId?: string;
  items: BillItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  date: string;
}

export interface StockAlert {
  medicine: Medicine;
  severity: 'critical' | 'low';
}

export type View =
  | 'dashboard'
  | 'inventory'
  | 'alerts'
  | 'prescriptions'
  | 'billing'
  | 'reports';

export interface SalesSummary {
  totalRevenue: number;
  totalBills: number;
  averageBillValue: number;
  topMedicines: { name: string; quantity: number; revenue: number }[];
  dailySales: { date: string; revenue: number; bills: number }[];
  paymentBreakdown: Record<PaymentMethod, number>;
}
