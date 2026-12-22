export interface Product {
  photo?: string;
  for_sale?: number;
  id: number;
  name: string;
  sku: string;
  category: string;
  unit: string;
  buy: number;
  sell: number;
  stock: number;
  min: number;
  active: number;
}
export interface Transaction {
  id: number;
  type: "IN" | "OUT";
  category: string;
  amount: number;
  payment: string;
  note: string;
  created: string;
}
export interface StockLog {
  id: number;
  product_id: number;
  name: string;
  type: string;
  qty: number;
  cost: number;
  note: string;
  created: string;
}
export interface StockNotification {
  id: number;
  product_id: number;
  type: string;
  message: string;
  created: string;
}
export interface StoreState {
  products: Product[];
  transactions: Transaction[];
  logs: StockLog[];
  notifications: StockNotification[];
}
export type Page =
  | "Dashboard"
  | "Barang"
  | "Kasir POS"
  | "Restock"
  | "Keuangan"
  | "Notifikasi"
  | "Laporan";
export type Period =
  | "Hari ini"
  | "7 hari terakhir"
  | "Minggu ini"
  | "Bulan ini"
  | "Kustom";
export type Action = (
  action: string,
  data: Record<string, unknown>,
) => Promise<void>;
