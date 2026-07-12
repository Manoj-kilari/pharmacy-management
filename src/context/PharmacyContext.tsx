import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import type {
  Medicine,
  Prescription,
  Bill,
  BillItem,
  PaymentMethod,
  PrescriptionStatus,
} from '../types';
import { seedMedicines, seedPrescriptions, seedBills } from '../data/seed';
import {
  generateId,
  generateBillNo,
  getStockAlerts,
  computeSalesSummary,
} from '../utils/helpers';

interface PharmacyContextValue {
  medicines: Medicine[];
  prescriptions: Prescription[];
  bills: Bill[];
  stockAlerts: ReturnType<typeof getStockAlerts>;
  salesSummary: ReturnType<typeof computeSalesSummary>;
  addMedicine: (medicine: Omit<Medicine, 'id'>) => void;
  updateMedicine: (id: string, updates: Partial<Medicine>) => void;
  deleteMedicine: (id: string) => void;
  updatePrescriptionStatus: (id: string, status: PrescriptionStatus, notes?: string) => void;
  createBill: (params: {
    customerName: string;
    customerPhone: string;
    items: BillItem[];
    prescriptionId?: string;
    discount: number;
    paymentMethod: PaymentMethod;
  }) => Bill | null;
}

const PharmacyContext = createContext<PharmacyContextValue | null>(null);

export function PharmacyProvider({ children }: { children: ReactNode }) {
  const [medicines, setMedicines] = useState<Medicine[]>(seedMedicines);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(seedPrescriptions);
  const [bills, setBills] = useState<Bill[]>(seedBills);

  const stockAlerts = useMemo(() => getStockAlerts(medicines), [medicines]);
  const salesSummary = useMemo(() => computeSalesSummary(bills), [bills]);

  const addMedicine = useCallback((medicine: Omit<Medicine, 'id'>) => {
    setMedicines((prev) => [...prev, { ...medicine, id: generateId('med') }]);
  }, []);

  const updateMedicine = useCallback((id: string, updates: Partial<Medicine>) => {
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
    );
  }, []);

  const deleteMedicine = useCallback((id: string) => {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const updatePrescriptionStatus = useCallback(
    (id: string, status: PrescriptionStatus, notes?: string) => {
      setPrescriptions((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status, notes: notes ?? p.notes } : p
        )
      );
    },
    []
  );

  const createBill = useCallback(
    (params: {
      customerName: string;
      customerPhone: string;
      items: BillItem[];
      prescriptionId?: string;
      discount: number;
      paymentMethod: PaymentMethod;
    }): Bill | null => {
      if (params.items.length === 0) return null;

      for (const item of params.items) {
        const medicine = medicines.find((m) => m.id === item.medicineId);
        if (!medicine || medicine.stock < item.quantity) return null;
      }

      const subtotal = params.items.reduce((sum, i) => sum + i.total, 0);
      const tax = subtotal * 0.05;
      const total = subtotal + tax - params.discount;

      const bill: Bill = {
        id: generateId('bill'),
        billNo: generateBillNo(bills),
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        prescriptionId: params.prescriptionId,
        items: params.items,
        subtotal,
        tax,
        discount: params.discount,
        total,
        paymentMethod: params.paymentMethod,
        date: new Date().toISOString().slice(0, 10),
      };

      setMedicines((prev) =>
        prev.map((m) => {
          const item = params.items.find((i) => i.medicineId === m.id);
          return item ? { ...m, stock: m.stock - item.quantity } : m;
        })
      );

      setBills((prev) => [...prev, bill]);
      return bill;
    },
    [medicines, bills]
  );

  const value: PharmacyContextValue = {
    medicines,
    prescriptions,
    bills,
    stockAlerts,
    salesSummary,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    updatePrescriptionStatus,
    createBill,
  };

  return (
    <PharmacyContext.Provider value={value}>{children}</PharmacyContext.Provider>
  );
}

export function usePharmacy() {
  const ctx = useContext(PharmacyContext);
  if (!ctx) throw new Error('usePharmacy must be used within PharmacyProvider');
  return ctx;
}
