export interface InventoryItem {
  sku: string;
  name: string;
  category: string;
  currentStock: number;
  unit: string;
  minLevel: number;
  price: number;
}

export interface InwardRecord {
  id: string;
  date: string;
  sku: string;
  name: string;
  quantity: number;
  supplier: string;
  unitPrice: number;
  totalValue: number;
  loggedBy: string;
}

export interface OutwardRecord {
  id: string;
  date: string;
  sku: string;
  name: string;
  quantity: number;
  customer: string;
  unitPrice: number;
  totalValue: number;
  loggedBy: string;
  purpose: string;
}

export interface UserSession {
  username: string;
  role: 'admin' | 'staff';
  token: string;
}

export interface DashboardStats {
  totalItems: number;
  totalValue: number;
  lowStockCount: number;
  inwardCount: number;
  outwardCount: number;
}

export interface CartItem {
  sku: string;
  name: string;
  currentStock: number;
  unit: string;
  price: number;
  quantity: number;
  unitPrice: number;
  purpose: string;
}

export interface PendingApprovalItem {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  purpose?: string;
  unit?: string;
}

export interface PendingApproval {
  id: string;
  date: string;
  type: "single" | "bulk";
  customer: string;
  loggedBy: string;
  status: "pending" | "approved" | "rejected";
  items: PendingApprovalItem[];
  totalValue: number;
}

export interface UserAccount {
  username: string;
  password?: string;
  role: "admin" | "staff";
}


