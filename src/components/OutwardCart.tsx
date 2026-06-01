import { useState, FormEvent } from "react";
import { 
  ShoppingCart, 
  Trash2, 
  Check, 
  X, 
  Calendar, 
  User, 
  FileText, 
  ChevronRight, 
  ArrowLeft,
  AlertCircle
} from "lucide-react";
import { CartItem } from "../types";

interface OutwardCartProps {
  cart: CartItem[];
  onUpdateCartItem: (sku: string, updates: Partial<CartItem>) => void;
  onRemoveFromCart: (sku: string) => void;
  onClearCart: () => void;
  onBulkOutwardSubmit: (payload: {
    customer: string;
    date?: string;
    dispatchItems: Array<{
      sku: string;
      quantity: number;
      unitPrice?: number;
      purpose?: string;
    }>;
  }) => Promise<any>;
  onNavigateToStock: () => void;
  userRole: "admin" | "staff";
}

export default function OutwardCart({
  cart,
  onUpdateCartItem,
  onRemoveFromCart,
  onClearCart,
  onBulkOutwardSubmit,
  onNavigateToStock,
  userRole
}: OutwardCartProps) {
  const [customer, setCustomer] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Totals calculations
  const totalQty = cart.reduce((acc, c) => acc + c.quantity, 0);
  const totalValue = cart.reduce((acc, c) => acc + (c.quantity * c.unitPrice), 0);

  const handleSubmitBulk = async (e: FormEvent) => {
    e.preventDefault();
    if (!customer.trim()) {
      setError("Please specify a valid customer name for the dispatch manifest.");
      return;
    }
    if (cart.length === 0) {
      setError("Your dispatch cart is empty.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    const payload = {
      customer: customer.trim(),
      date,
      dispatchItems: cart.map(item => ({
        sku: item.sku,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        purpose: item.purpose
      }))
    };

    try {
      const res = await onBulkOutwardSubmit(payload);
      setSuccess(res.message || "Combined outward shipment successfully approved and logged!");
      setCustomer("");
    } catch (err: any) {
      setError(err.message || "Failed to finalize bulk shipment dispatch transaction.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-xl mx-auto shadow-xl text-center space-y-6 animate-fadeIn">
        <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
          <Check className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white tracking-tight">Dispatch Approved Successfully</h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
            {success}
          </p>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              setSuccess(null);
              onNavigateToStock();
            }}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all shadow-md"
          >
            Review Stock Database
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-12 text-center max-w-xl mx-auto shadow-xl space-y-6 animate-fadeIn">
        <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center mx-auto">
          <ShoppingCart className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-200">Dispatch Cart Is Empty</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            You have not compiled any items for combined outward shipping yet. Browse the inventory journal and add items to begin collective dispatching.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateToStock}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Browse Stock Inventory
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* 1. Left side - Cart Items compilation table */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Combined Shipments Builder</h2>
              <p className="text-[10px] text-slate-500">Formulating bulk outbound dispatch manifest</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearCart}
            className="text-[10px] px-3 py-1.5 border border-slate-800 hover:border-red-900 bg-slate-950/40 hover:bg-red-950/20 text-slate-400 hover:text-red-300 font-semibold rounded-lg cursor-pointer transition-all"
          >
            Clear Cart
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-900/20 border border-red-900 text-red-200 text-xs rounded-xl flex items-start gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span className="text-[11px] font-medium leading-tight">{error}</span>
          </div>
        )}

        {/* List of Cart Items */}
        <div className="divide-y divide-slate-800/60 max-h-[460px] overflow-y-auto pr-1">
          {cart.map((item) => {
            const lineTotal = item.quantity * item.unitPrice;
            const isOutOfStock = item.currentStock < item.quantity;

            return (
              <div 
                key={item.sku} 
                className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 first:pt-1 last:pb-1 ${
                  isOutOfStock ? "bg-red-950/10 p-2 rounded-lg border border-red-900/35" : ""
                }`}
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-start justify-between sm:justify-start gap-2">
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-slate-800 text-slate-400 rounded-md border border-slate-750">
                      {item.sku}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Stock: <span className="text-white font-bold">{item.currentStock} {item.unit}</span>
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                  
                  {/* Inline purpose specification */}
                  <div className="flex items-center gap-1.5 max-w-sm mt-1">
                    <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <input
                      type="text"
                      value={item.purpose}
                      placeholder="Shipment memo/purpose for this item"
                      onChange={(e) => onUpdateCartItem(item.sku, { purpose: e.target.value })}
                      className="bg-slate-950 border border-slate-850/80 rounded-lg py-1 px-2 text-[10px] text-slate-350 focus:border-indigo-500 outline-hidden w-full placeholder-slate-600 font-medium"
                    />
                  </div>
                </div>

                {/* Quantitative controls block */}
                <div className="flex items-center gap-4 justify-between sm:justify-end">
                  {/* Quantity selector */}
                  <div className="space-y-1 text-center sm:text-right">
                    <label className="block text-[9px] font-bold text-slate-500 font-mono tracking-wider uppercase">Quantity</label>
                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-850/80">
                      <button
                        type="button"
                        onClick={() => onUpdateCartItem(item.sku, { quantity: item.quantity - 1 })}
                        className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 rounded cursor-pointer text-xs font-bold transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={item.quantity}
                        min="1"
                        max={item.currentStock}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (!isNaN(val)) {
                            onUpdateCartItem(item.sku, { quantity: val });
                          }
                        }}
                        className="w-10 bg-transparent text-center text-[11px] font-bold text-white focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateCartItem(item.sku, { quantity: item.quantity + 1 })}
                        className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 rounded cursor-pointer text-xs font-bold transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Unit price dispatch override */}
                  <div className="space-y-1 text-right">
                    <label className="block text-[9px] font-bold text-slate-500 font-mono tracking-wider uppercase">Outward Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.unitPrice}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val)) {
                          onUpdateCartItem(item.sku, { unitPrice: val });
                        }
                      }}
                      className="bg-slate-950 border border-slate-850/80 rounded-lg py-1 px-2 text-[11px] font-bold text-indigo-400 text-right focus:border-indigo-500 outline-hidden w-20"
                    />
                  </div>

                  {/* Total line value */}
                  <div className="space-y-1 text-right min-w-[70px]">
                    <span className="block text-[9px] font-bold text-slate-500 font-mono tracking-wider uppercase">Line Total</span>
                    <span className="text-[11px] font-bold text-white block pt-1.5">
                      ${lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Delete from cart row action */}
                  <button
                    type="button"
                    onClick={() => onRemoveFromCart(item.sku)}
                    className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-950/20 border border-transparent hover:border-red-900/30 rounded-xl cursor-pointer transition-all self-end"
                    title={`Remove ${item.name} from combined order`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Right side - Checkout manifestation details */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs space-y-5">
        <h3 className="text-xs font-bold text-white pb-3 border-b border-slate-800/80 tracking-wide uppercase font-mono">
          Outward Manifest Check
        </h3>

        <form onSubmit={handleSubmitBulk} className="space-y-4">
          
          {/* Customer input */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" />
              Customer Name / Corporate Account <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="e.g. Acme Corporations Co."
              className="w-full bg-slate-950 border border-slate-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-2 text-xs font-semibold text-white placeholder-slate-650 outline-hidden transition-all"
            />
          </div>

          {/* Date input */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              Manifest dispatch timestamp
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-hidden transition-all"
            />
          </div>

          {/* Core breakdown table */}
          <div className="bg-slate-950/40 border border-slate-800/60 p-4 rounded-xl space-y-3.5">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase font-mono tracking-wider">Order Summary</h4>
            
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Total Line Rows</span>
              <span className="text-white font-bold">{cart.length} lines</span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Total Dispatch Qty</span>
              <span className="text-white font-bold">{totalQty} units</span>
            </div>

            <hr className="border-slate-800/60" />

            <div className="flex justify-between items-baseline">
              <span className="text-xs text-slate-400 font-bold">Grand Cost Val</span>
              <span className="text-sm font-black text-emerald-400">
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Submit authorization action */}
          <button
            type="submit"
            disabled={loading || cart.length === 0}
            className={`w-full py-3 px-4 rounded-xl text-xs font-bold text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
              loading 
                ? "bg-slate-800 text-slate-500 cursor-not-allowed" 
                : "bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-900/20 active:scale-98"
            }`}
          >
            {loading ? (
              <>Processing Combined Outward Petition...</>
            ) : userRole === "staff" ? (
              <>
                Request Admin Approval for combined list <ChevronRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Confirm & Dispatch combined list <ChevronRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        <p className="text-[10px] text-slate-500 text-center leading-relaxed">
          Approving this ticket atomically reduces available stock for all listed rows and registers live outward manifests permanently in host sheets.
        </p>
      </div>
    </div>
  );
}
