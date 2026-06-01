import { InventoryItem, InwardRecord, OutwardRecord, UserSession, UserAccount } from "../types";

// Token storage key
const AUTH_TOKEN_KEY = "inventory_auth_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function storeToken(token: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

// Global API Caller Helper
async function apiCall(endpoint: string, method = "GET", body: any = null) {
  const token = getStoredToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const options: RequestInit = {
    method,
    headers,
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(endpoint, options);
  
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Login Authentication
  async login(username: string, password: string): Promise<UserSession> {
    const session: UserSession = await apiCall("/api/auth/login", "POST", { username, password });
    storeToken(session.token);
    return session;
  },

  // Logout Session
  async logout(): Promise<void> {
    try {
      await apiCall("/api/auth/logout", "POST");
    } catch (e) {
      // Ignore network errors on logout
    }
    clearStoredToken();
  },

  // Resume User Session
  async getSession(): Promise<UserSession> {
    return apiCall("/api/auth/session");
  },

  // Sync Inventory (Items, Inward, Outward)
  async fetchInventory(): Promise<{ items: InventoryItem[]; inward: InwardRecord[]; outward: OutwardRecord[] }> {
    return apiCall("/api/inventory");
  },

  // Define new Item SKU
  async createItem(item: Partial<InventoryItem>): Promise<any> {
    return apiCall("/api/inventory/item", "POST", item);
  },

  // Delete dynamic inventory item SKU (Admin only)
  async deleteItem(sku: string): Promise<any> {
    return apiCall(`/api/inventory/item/${encodeURIComponent(sku)}`, "DELETE");
  },

  // Create dynamic custom stock category (Admin only)
  async createCategory(categoryName: string): Promise<any> {
    return apiCall("/api/inventory/category", "POST", { categoryName });
  },

  // Delete dynamic custom stock category (Admin only)
  async deleteCategory(categoryName: string): Promise<any> {
    return apiCall(`/api/inventory/category/${encodeURIComponent(categoryName)}`, "DELETE");
  },

  // Update Stock Safety Alert limit
  async updateSafeLimit(sku: string, minLevel: number): Promise<any> {
    return apiCall("/api/inventory/item/safelimit", "POST", { sku, minLevel });
  },

  // Log inward stock
  async logInward(record: Partial<InwardRecord>): Promise<any> {
    return apiCall("/api/inventory/inward", "POST", record);
  },

  // Log outward stock
  async logOutward(record: Partial<OutwardRecord>): Promise<any> {
    return apiCall("/api/inventory/outward", "POST", record);
  },

  // Log bulk outward stock (combined cart approval)
  async logBulkOutward(payload: { customer: string; date?: string; dispatchItems: Array<{ sku: string; quantity: number; unitPrice?: number; purpose?: string }> }): Promise<any> {
    return apiCall("/api/inventory/outward/bulk", "POST", payload);
  },

  // Direct base64 Excel upload
  async uploadExcel(base64Data: string): Promise<any> {
    return apiCall("/api/inventory/upload", "POST", { fileBase64: base64Data });
  },

  // Convert current server Excel to blob for downloading
  async downloadExcelBlob(): Promise<Blob> {
    const token = getStoredToken();
    const response = await fetch("/api/inventory/download", {
      headers: token ? { "Authorization": `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error("Unable to export Excel file from Cloud Server.");
    }
    return response.blob();
  },

  // Approve outward request (Admin only)
  async approveRequest(id: string): Promise<any> {
    return apiCall(`/api/inventory/approvals/${encodeURIComponent(id)}/approve`, "POST");
  },

  // Reject outward request (Admin only)
  async rejectRequest(id: string): Promise<any> {
    return apiCall(`/api/inventory/approvals/${encodeURIComponent(id)}/reject`, "POST");
  },

  // Fetch users list (Admin only)
  async fetchUsers(): Promise<any> {
    return apiCall("/api/users");
  },

  // Create new user account (Admin only)
  async createUser(user: UserAccount): Promise<any> {
    return apiCall("/api/users", "POST", user);
  },

  // Delete user account (Admin only)
  async deleteUser(username: string): Promise<any> {
    return apiCall(`/api/users/${encodeURIComponent(username)}`, "DELETE");
  }
};
