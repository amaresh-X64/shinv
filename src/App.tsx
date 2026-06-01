import { useState, useEffect } from "react";
import { 
  PlusSquare, 
  LayoutDashboard, 
  TableProperties, 
  ArrowLeftRight, 
  FileSpreadsheet, 
  LogOut, 
  User, 
  RefreshCw, 
  Clock,
  BellRing,
  Menu,
  X,
  ShoppingCart
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import StockList from "./components/StockList";
import InwardOutwardForms from "./components/InwardOutwardForms";
import ExcelSync from "./components/ExcelSync";
import OutwardCart from "./components/OutwardCart";
import OutwardApprovals from "./components/OutwardApprovals";
import UserManagement from "./components/UserManagement";
import { api } from "./utils/api";
import { InventoryItem, InwardRecord, OutwardRecord, UserSession, CartItem, PendingApproval, UserAccount } from "./types";

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  
  // App state
  const [activeTab, setActiveTab] = useState<"dashboard" | "stock" | "forms" | "sync" | "cart" | "approvals" | "users">("dashboard");
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [inward, setInward] = useState<InwardRecord[]>([]);
  const [outward, setOutward] = useState<OutwardRecord[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cart state for combined outward dispatches
  const [cart, setCart] = useState<CartItem[]>([]);

  // Function to add an item to the combined log cart
  const handleAddToCart = (item: InventoryItem, qty: number = 1) => {
    if (item.currentStock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.sku.toUpperCase() === item.sku.toUpperCase());
      if (existing) {
        // Limit quantity to stock available
        const newQty = Math.min(existing.quantity + qty, item.currentStock);
        return prev.map((c) =>
          c.sku.toUpperCase() === item.sku.toUpperCase()
            ? { ...c, quantity: newQty }
            : c
        );
      }
      return [
        ...prev,
        {
          sku: item.sku,
          name: item.name,
          currentStock: item.currentStock,
          unit: item.unit || "pcs",
          price: item.price,
          quantity: Math.min(qty, item.currentStock),
          unitPrice: parseFloat((item.price * 1.2).toFixed(2)),
          purpose: "Combined Shipment"
        }
      ];
    });
  };

  // Function to update item in cart
  const handleUpdateCartItem = (sku: string, updates: Partial<CartItem>) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.sku.toUpperCase() === sku.toUpperCase()) {
          const updated = { ...c, ...updates };
          if (updated.quantity !== undefined) {
            // clamp quantity between 1 and available stock
            updated.quantity = Math.max(1, Math.min(updated.quantity, c.currentStock));
          }
          return updated;
        }
        return c;
      })
    );
  };

  // Remove from cart
  const handleRemoveFromCart = (sku: string) => {
    setCart((prev) => prev.filter((c) => c.sku.toUpperCase() !== sku.toUpperCase()));
  };

  // Clear entire cart
  const handleClearCart = () => {
    setCart([]);
  };

  // Quick Action Forms state variables
  const [prefilledSku, setPrefilledSku] = useState<string | null>(null);
  const [prefilledType, setPrefilledType] = useState<"inward" | "outward" | undefined>(undefined);

  // Time stamp state
  const [currentTime, setCurrentTime] = useState("");

  // Mobile navigation drawer toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Visual notification panel dropdown toggle
  const [showNotifications, setShowNotifications] = useState(false);

  // 1. Initial Session Handshake
  useEffect(() => {
    async function initSession() {
      try {
        const activeSession = await api.getSession();
        setSession(activeSession);
      } catch (err) {
        // No active or valid token. That's fine. Go to login page.
      } finally {
        setCheckingSession(false);
      }
    }
    initSession();

    // UTC time ticking
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toUTCString().replace("GMT", "UTC"));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // 2. Load stock details when authenticated
  const loadInventories = async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.fetchInventory() as any;
      setItems(data.items);
      setInward(data.inward);
      setOutward(data.outward);
      if (data.categories) {
        setCategories(data.categories);
      }
      if (data.pendingApprovals) {
        setPendingApprovals(data.pendingApprovals);
      }
      if (data.userAccounts) {
        setUserAccounts(data.userAccounts);
      }
    } catch (err: any) {
      setError(err.message || "Failed pulling inventory details from Express server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      loadInventories();
    }
  }, [session]);

  const handleLoginSuccess = (uname: string, urole: "admin" | "staff", token: string) => {
    setSession({ username: uname, role: urole, token });
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await api.logout();
      setSession(null);
      setItems([]);
      setInward([]);
      setOutward([]);
      setPendingApprovals([]);
      setUserAccounts([]);
      setCategories([]);
      setPrefilledSku(null);
      setPrefilledType(undefined);
    } catch (err) {
      // Offline fallback
      setSession(null);
    } finally {
      setLoading(false);
    }
  };

  // Callback triggers when Excel file is uploaded successfully
  const handleExcelSyncCompleted = (newItems: InventoryItem[], newInward: InwardRecord[], newOutward: OutwardRecord[], newCategories?: string[], newPendingApprovals?: PendingApproval[], newUserAccounts?: UserAccount[]) => {
    setItems(newItems);
    setInward(newInward);
    setOutward(newOutward);
    if (newCategories) {
      setCategories(newCategories);
    }
    if (newPendingApprovals) {
      setPendingApprovals(newPendingApprovals);
    }
    if (newUserAccounts) {
      setUserAccounts(newUserAccounts);
    }
  };

  // Item Registry profile creation
  const handleCreateItem = async (newItem: Partial<InventoryItem>) => {
    const res = await api.createItem(newItem);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.categories) {
      setCategories(res.categories);
    }
  };

  // Item Registry profile deletion (Admin only)
  const handleDeleteItem = async (sku: string) => {
    const res = await api.deleteItem(sku);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.categories) {
      setCategories(res.categories);
    }
  };

  // Dynamic admin category registration callback
  const handleCreateCategory = async (categoryName: string) => {
    const res = await api.createCategory(categoryName);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.categories) {
      setCategories(res.categories);
    }
  };

  // Dynamic admin category deletion callback
  const handleDeleteCategory = async (categoryName: string) => {
    const res = await api.deleteCategory(categoryName);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.categories) {
      setCategories(res.categories);
    }
  };

  // Update item minimum safety level threshold
  const handleUpdateSafeLimit = async (sku: string, minLevel: number) => {
    const res = await api.updateSafeLimit(sku, minLevel);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
  };

  // Process transaction logs (Inward supply receipt)
  const handleInwardSubmit = async (record: Partial<InwardRecord>) => {
    const res = await api.logInward(record);
    // Overwrite cached stock states instantly
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    return res;
  };

  // Process transaction logs (Outward supply dispatch)
  const handleOutwardSubmit = async (record: Partial<OutwardRecord>) => {
    const res = await api.logOutward(record);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.pendingApprovals) {
      setPendingApprovals(res.pendingApprovals);
    }
    return res;
  };

  // Process combined bulk outward dispatch (Cart approval)
  const handleBulkOutwardSubmit = async (payload: { customer: string; date?: string; dispatchItems: Array<{ sku: string; quantity: number; unitPrice?: number; purpose?: string }> }) => {
    const res = await api.logBulkOutward(payload);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.categories) {
      setCategories(res.categories);
    }
    if (res.pendingApprovals) {
      setPendingApprovals(res.pendingApprovals);
    }
    setCart([]); // Clear cart upon successful dispatch
    return res;
  };

  // Admin approves outward request
  const handleApproveRequest = async (id: string) => {
    const res = await api.approveRequest(id);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.pendingApprovals) {
      setPendingApprovals(res.pendingApprovals);
    }
  };

  // Admin rejects outward request
  const handleRejectRequest = async (id: string) => {
    const res = await api.rejectRequest(id);
    setItems(res.items);
    setInward(res.inward);
    setOutward(res.outward);
    if (res.pendingApprovals) {
      setPendingApprovals(res.pendingApprovals);
    }
  };

  // Register new user credentials (Admin only)
  const handleAddUser = async (user: UserAccount) => {
    const res = await api.createUser(user);
    if (res.userAccounts) {
      setUserAccounts(res.userAccounts);
    }
    return res;
  };

  // Remove registered user credentials (Admin only)
  const handleDeleteUser = async (username: string) => {
    const res = await api.deleteUser(username);
    if (res.userAccounts) {
      setUserAccounts(res.userAccounts);
    }
    return res;
  };

  // Shortcuts logic mapping
  const triggerQuickStockAction = (action: "inward" | "outward", targetSku: string) => {
    setPrefilledSku(targetSku);
    setPrefilledType(action);
    setActiveTab("forms");
  };

  // App loading splash handshaker
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin" />
        <p className="text-slate-400 text-xs font-medium font-mono">Securing live synchronization connection...</p>
      </div>
    );
  }

  // Not signed in? Present authentication panel
  if (!session) {
    return <Login onLoginSuccess={handleLoginSuccess} apiLogin={api.login} />;
  }

  const lowStockItems = items.filter(item => item.currentStock <= item.minLevel);
  const lowStockCount = lowStockItems.length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      
      {/* 1. Header Toolbar details */}
      <header className="bg-slate-900 text-white border-b border-slate-800 px-6 py-4 flex items-center justify-between shadow-md relative z-30 shrink-0">
        
        {/* Brand Banner Name */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center font-bold text-xs tracking-tight text-white select-none">
            SH
          </div>
          <div>
            <h1 className="text-sm font-black tracking-wider text-white">SHINV</h1>
            <p className="text-[10px] text-indigo-300 font-mono tracking-wider font-semibold">CLOUD EXCEL LEDGER</p>
          </div>
        </div>

        {/* System Meta Informers (Hiding any technical port noise / telemetry, keeping it human and humble) */}
        <div className="hidden md:flex items-center gap-8 text-xs">
          
          {/* Calendar status */}
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="font-mono text-[10.5px] tracking-wide select-all bg-slate-950/60 p-1 px-2.5 rounded-lg border border-slate-800/80 text-indigo-300">
              {currentTime || "Ticking calendar..."}
            </span>
          </div>

          {/* User profile capsule info */}
          <div className="flex items-center gap-2 bg-slate-800 px-3.5 py-1.5 rounded-xl border border-slate-700/60 shadow-inner">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
            <span className="font-medium text-[11px] text-slate-200 uppercase flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-400" />
              {session.username} ({session.role})
            </span>
          </div>

        </div>

        {/* Global Action Handlers: Reload & Logout */}
        <div className="flex items-center gap-2.5">
          {/* Bell Notification Icon with Badge */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              title="Low Stock Alerts"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-slate-850 cursor-pointer relative flex items-center justify-center"
            >
              <BellRing className={`w-4 h-4 ${lowStockCount > 0 ? 'text-amber-400 animate-pulse' : ''}`} />
              {lowStockCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1 border border-slate-900 shadow-md">
                  {lowStockCount}
                </span>
              )}
            </button>

            {/* Click dropdown overlay for out-of-bounds auto-close */}
            {showNotifications && (
              <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
            )}

            {/* Dropdown list items */}
            {showNotifications && (
              <div className="absolute right-0 mt-2.5 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 space-y-3 z-50 text-white animate-fadeIn">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-bold text-slate-200">Safety Threshold Alerts</h4>
                  <span className="text-[10px] bg-red-500/10 text-red-400 font-semibold px-2 py-0.5 rounded-full">
                    {lowStockCount} critical
                  </span>
                </div>
                
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-850 scrollbar-track-transparent">
                  {lowStockCount === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      All inventory levels are within safe operating minimums.
                    </div>
                  ) : (
                    lowStockItems.map(item => (
                      <div 
                        key={item.sku}
                        onClick={() => {
                          triggerQuickStockAction("inward", item.sku);
                          setShowNotifications(false);
                        }}
                        className="p-2.5 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-slate-700/80 rounded-xl space-y-1 cursor-pointer transition-all group"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200 group-hover:text-indigo-400 transition-colors font-mono">{item.sku}</span>
                          <span className="text-red-400 font-bold font-mono text-[10px] bg-red-500/10 px-1.5 py-0.5 rounded">
                            {item.currentStock} {item.unit} left
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">{item.name}</p>
                        <div className="flex items-center justify-between pt-1 text-[9px] text-slate-500">
                          <span>Safety min: {item.minLevel}</span>
                          <span className="text-indigo-400 font-semibold group-hover:underline">Quick Stock Receipt →</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={loadInventories}
            disabled={loading}
            title="Reload database sync statistics"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-slate-850 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
          </button>
          
          <button
            id="global-logout-btn"
            onClick={handleLogout}
            title="Terminates secure sessions"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-900 rounded-xl hover:text-rose-200 text-slate-300 text-xs font-semibold hover:shadow-md cursor-pointer transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>

          {/* Mobile menu icon */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </header>

      {/* 2. Primary layout body wrapper */}
      <div className="flex-1 flex flex-col md:flex-row relative">
        
        {/* Navigation Sidebar */}
        <nav className={`shrink-0 bg-slate-900 text-slate-300 border-r border-slate-800/80 w-full md:w-64 max-h-[250px] md:max-h-none overflow-y-auto p-4 z-20 ${
          mobileMenuOpen ? "block absolute top-0 left-0 right-0 py-6 text-center border-b" : "hidden md:block"
        }`}>
          
          <div className="space-y-1 md:space-y-1.5 w-full">
            
            <button
              id="sidebar-nav-dashboard"
              onClick={() => { setActiveTab("dashboard"); setMobileMenuOpen(false); }}
              className={`w-full text-left flex items-center gap-3 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Core Dashboard Analytics
            </button>

            <button
              id="sidebar-nav-stock"
              onClick={() => { setActiveTab("stock"); setMobileMenuOpen(false); }}
              className={`w-full text-left flex items-center gap-3 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "stock"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <TableProperties className="w-4 h-4 shrink-0" />
              Stock Inventory Journal
            </button>

            <button
              id="sidebar-nav-forms"
              onClick={() => { 
                setActiveTab("forms"); 
                setPrefilledSku(null); 
                setPrefilledType(undefined);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left flex items-center gap-3 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "forms"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              Inward / Outward Logs
            </button>

            <button
              id="sidebar-nav-cart"
              onClick={() => { setActiveTab("cart"); setMobileMenuOpen(false); }}
              className={`w-full text-left flex items-center justify-between py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "cart"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-4 h-4 shrink-0" />
                Combined Outward Cart
              </div>
              {cart.length > 0 && (
                <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full shadow-xs shrink-0 font-mono animate-pulse">
                  {cart.length}
                </span>
              )}
            </button>

            <button
              id="sidebar-nav-approvals"
              onClick={() => { setActiveTab("approvals"); setMobileMenuOpen(false); }}
              className={`w-full text-left flex items-center justify-between py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "approvals"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Outward Approvals</span>
              </div>
              {pendingApprovals.filter(p => p.status === "pending").length > 0 && (
                <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full shadow-xs shrink-0 font-mono animate-pulse">
                  {pendingApprovals.filter(p => p.status === "pending").length}
                </span>
              )}
            </button>

            {session?.username?.toLowerCase() === "admin" && (
              <button
                id="sidebar-nav-users"
                onClick={() => { setActiveTab("users"); setMobileMenuOpen(false); }}
                className={`w-full text-left flex items-center gap-3 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === "users"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "hover:bg-slate-800 hover:text-white"
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>User Management</span>
              </button>
            )}

            <button
              id="sidebar-nav-sync"
              onClick={() => { setActiveTab("sync"); setMobileMenuOpen(false); }}
              className={`w-full text-left flex items-center gap-3 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "sync"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              Excel Sync Center
            </button>

          </div>

          {/* Quick Informational Box tucked in bottom of sidebar */}
          <div className="hidden md:block mt-24 p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 text-[10px] text-slate-500 leading-relaxed font-sans">
            <div className="font-semibold text-slate-400 mb-1 font-mono uppercase text-[9px] tracking-wide">Sync Methodology:</div>
            All stock logs update the host Excel sheet first on disk, ensuring complete sync on downstream download operations.
          </div>

        </nav>

        {/* Core Content canvas */}
        <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full overflow-y-auto space-y-4">
          
          {error && (
            <div className="p-4 bg-red-100 border border-red-200 text-red-800 text-xs rounded-xl flex items-start gap-2.5">
              <span>✕</span>
              <div>
                <p className="font-bold">Server Synchronization Error</p>
                <p className="text-[11px] text-red-600 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Render Active Screen Panel */}
          <div className="relative">
            {activeTab === "dashboard" && (
              <Dashboard 
                items={items} 
                inward={inward} 
                outward={outward}
                userRole={session.role}
                onNavigateToStock={() => setActiveTab("stock")}
                onNavigateToInward={() => triggerQuickStockAction("inward", "")}
                onNavigateToOutward={() => triggerQuickStockAction("outward", "")}
                onTriggerAction={triggerQuickStockAction}
              />
            )}

            {activeTab === "stock" && (
              <StockList 
                items={items} 
                userRole={session.role}
                onCreateItem={handleCreateItem}
                onDeleteItem={handleDeleteItem}
                categories={categories}
                onCreateCategory={handleCreateCategory}
                onDeleteCategory={handleDeleteCategory}
                onUpdateSafeLimit={handleUpdateSafeLimit}
                onTriggerAction={triggerQuickStockAction}
                onAddToCart={handleAddToCart}
              />
            )}

            {activeTab === "forms" && (
              <InwardOutwardForms
                items={items}
                userRole={session.role}
                prefilledSku={prefilledSku}
                initialType={prefilledType}
                onInwardSubmit={handleInwardSubmit}
                onOutwardSubmit={handleOutwardSubmit}
                inwardList={inward}
                outwardList={outward}
              />
            )}

            {activeTab === "cart" && (
              <OutwardCart
                cart={cart}
                onUpdateCartItem={handleUpdateCartItem}
                onRemoveFromCart={handleRemoveFromCart}
                onClearCart={handleClearCart}
                onBulkOutwardSubmit={handleBulkOutwardSubmit}
                onNavigateToStock={() => setActiveTab("stock")}
                userRole={session.role}
              />
            )}

            {activeTab === "sync" && (
              <ExcelSync 
                onSyncCompleted={handleExcelSyncCompleted}
                itemsCount={items.length}
                inwardCount={inward.length}
                outwardCount={outward.length}
                userRole={session.role}
              />
            )}

            {activeTab === "approvals" && (
              <OutwardApprovals
                pendingApprovals={pendingApprovals}
                userRole={session.role}
                onApprove={handleApproveRequest}
                onReject={handleRejectRequest}
              />
            )}

            {activeTab === "users" && session?.username?.toLowerCase() === "admin" && (
              <UserManagement
                userAccounts={userAccounts}
                loggedInUsername={session.username}
                onAddUser={handleAddUser}
                onDeleteUser={handleDeleteUser}
              />
            )}
          </div>

        </main>

      </div>

      {/* Decorative footer */}
      <footer className="bg-slate-900 border-t border-slate-800 px-6 py-3 text-slate-500 text-[10px] flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
        <div>Registered Warehouse: Central Cloud Container Node</div>
        <div className="font-mono">Security protocol SSL enabled</div>
      </footer>

    </div>
  );
}
