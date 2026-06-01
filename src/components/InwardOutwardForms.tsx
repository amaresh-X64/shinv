import React, { useState, useEffect } from "react";
import { 
  ArrowDownLeft, 
  ArrowUpRight, 
  Boxes, 
  User, 
  DollarSign, 
  Calendar, 
  HelpCircle,
  FileText,
  Truck,
  Building,
  CheckCircle,
  AlertCircle,
  ShoppingCart,
  Search,
  Tag
} from "lucide-react";
import { InventoryItem, InwardRecord, OutwardRecord } from "../types";

interface InwardOutwardFormsProps {
  items: InventoryItem[];
  userRole: "admin" | "staff";
  prefilledSku?: string | null;
  initialType?: "inward" | "outward";
  onInwardSubmit: (record: Partial<InwardRecord>) => Promise<any>;
  onOutwardSubmit: (record: Partial<OutwardRecord>) => Promise<any>;
  inwardList: InwardRecord[];
  outwardList: OutwardRecord[];
}

export default function InwardOutwardForms({
  items,
  userRole,
  prefilledSku,
  initialType = "inward",
  onInwardSubmit,
  onOutwardSubmit,
  inwardList,
  outwardList
}: InwardOutwardFormsProps) {
  const [activeTab, setActiveTab] = useState<"inward" | "outward">(
    userRole === "staff" ? "outward" : (initialType || "inward")
  );
  const [sku, setSku] = useState("");
  const [qty, setQty] = useState("");
  const [supplier, setSupplier] = useState("");
  const [customer, setCustomer] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [unitSalePrice, setUnitSalePrice] = useState("");
  const [purpose, setPurpose] = useState("Direct Client Sale");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Search and filter for Outward logs
  const [outwardSearch, setOutwardSearch] = useState("");
  const [outwardFilter, setOutwardFilter] = useState<"all" | "cart" | "manual">("all");

  // Auto-fill SKU details when selected
  const activeItem = items.find(i => i.sku === sku);

  // Compute filtered outward list for log layout
  const filteredOutwardList = outwardList.filter(rec => {
    const matchesSearch = 
      rec.sku.toLowerCase().includes(outwardSearch.toLowerCase()) ||
      (rec.name && rec.name.toLowerCase().includes(outwardSearch.toLowerCase())) ||
      rec.customer.toLowerCase().includes(outwardSearch.toLowerCase()) ||
      (rec.purpose && rec.purpose.toLowerCase().includes(outwardSearch.toLowerCase()));

    const isCart = rec.purpose && (
      rec.purpose.toLowerCase().includes("combined") || 
      rec.purpose.toLowerCase().includes("cart")
    );

    if (outwardFilter === "cart") {
      return matchesSearch && isCart;
    }
    if (outwardFilter === "manual") {
      return matchesSearch && !isCart;
    }
    return matchesSearch;
  });

  // Synchronize tabs if initial values change
  useEffect(() => {
    if (prefilledSku) {
      setSku(prefilledSku);
      setStatusMessage(null);
    }
  }, [prefilledSku]);

  useEffect(() => {
    if (initialType) {
      setActiveTab(initialType);
      setStatusMessage(null);
    }
  }, [initialType]);

  // Monitor stock and prefill standard cost/sale values
  useEffect(() => {
    if (activeItem) {
      if (activeTab === "inward") {
        setUnitCost(String(activeItem.price));
      } else {
        // Suggest automatic 20% selling markup on dispatches if not customized
        setUnitSalePrice(String(parseFloat((activeItem.price * 1.2).toFixed(2))));
      }
    } else {
      setUnitCost("");
      setUnitSalePrice("");
    }
  }, [sku, activeTab, activeItem]);

  // Submit Inward Transaction
  const handleInwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku || !qty || !supplier) {
      setStatusMessage({ text: "Please fill in all required specifications.", isError: true });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);

    try {
      await onInwardSubmit({
        sku,
        quantity: parseInt(qty),
        supplier: supplier.trim(),
        unitPrice: parseFloat(unitCost) || 0,
        date
      });
      
      setStatusMessage({ text: `Stock replenishment received for '${activeItem?.name || sku}'! Synced to Excel workbook.`, isError: false });
      
      // Reset inputs
      setQty("");
      setSupplier("");
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Failed to log restocking transaction.", isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Outward Transaction
  const handleOutwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku || !qty || !customer) {
      setStatusMessage({ text: "Please enter critical customer and dispatch quantity.", isError: true });
      return;
    }

    const currentQty = activeItem ? activeItem.currentStock : 0;
    const requestedQty = parseInt(qty);

    if (requestedQty > currentQty) {
      setStatusMessage({
        text: `Insufficient Stock Alert! Balance for was only ${currentQty} ${activeItem?.unit || 'pcs'}. Cannot dispatch ${requestedQty}.`,
        isError: true
      });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await onOutwardSubmit({
        sku,
        quantity: requestedQty,
        customer: customer.trim(),
        unitPrice: parseFloat(unitSalePrice) || 0,
        purpose,
        date
      });

      if (res && res.isPendingApproval) {
        setStatusMessage({ text: res.message || "Dispatch request submitted for Admin approval. Outward delivery pending review.", isError: false });
      } else {
        setStatusMessage({ text: `Dispatch process of ${requestedQty} units of '${activeItem?.name || sku}' was successful!`, isError: false });
      }
      
      setQty("");
      setCustomer("");
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Failed to log outward dispatch.", isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 font-sans">
      
      {/* Tab Forms column */}
      <div className="lg:col-span-3 space-y-6">
        
        {/* Tab Headers */}
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          {userRole === "admin" ? (
            <button
              id="active-inward-tab-btn"
              onClick={() => { setActiveTab("inward"); setStatusMessage(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === "inward"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-800"
              }`}
            >
              <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
              Inward Stock (Supply Receipt)
            </button>
          ) : (
            <div 
              title="Admin account required to record stock supply receipts"
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold text-slate-400 bg-slate-50 border border-transparent select-none cursor-not-allowed"
            >
              <ArrowDownLeft className="w-4 h-4 text-slate-350" />
              Inward Stock 🔐 (Admin Only)
            </div>
          )}
          
          <button
            id="active-outward-tab-btn"
            onClick={() => { setActiveTab("outward"); setStatusMessage(null); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
              activeTab === "outward"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-800"
            }`}
          >
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
            Outward Stock (Dispatches / Sales)
          </button>
        </div>

        {/* Form Container */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative">
          
          <div className="mb-6">
            <h3 className="font-bold text-slate-800 text-sm">
              {activeTab === "inward" ? "Log Inward Goods Delivery" : "Dispatch Outward Stocks"}
            </h3>
            <p className="text-slate-500 text-[11px] mt-0.5">
              {activeTab === "inward" 
                ? "Increase stock levels upon receipt of purchased goods. System updates average prices." 
                : "Decrease stock volumes for client dispatches, internal use, or relocation."}
            </p>
          </div>

          {statusMessage && (
            <div className={`p-4 mb-5 border rounded-xl text-xs flex items-start gap-2.5 ${
              statusMessage.isError 
                ? "bg-red-500/5 border-red-500/15 text-red-800" 
                : "bg-emerald-500/5 border-emerald-500/15 text-emerald-800"
            }`}>
              {statusMessage.isError ? (
                <AlertCircle className="w-4.5 h-4.5 text-red-500 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle className="w-4.5 h-4.5 text-emerald-500 shrink-0 mt-0.5" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {activeTab === "inward" ? (
            // INWARD FORM
            <form onSubmit={handleInwardSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* SKU Select Dropdown */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Select Target SKU <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="inward-sku-select"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  >
                    <option value="">-- Choose Stock Profile --</option>
                    {items.map(item => (
                      <option key={item.sku} value={item.sku}>
                        {item.sku} - {item.name} ({item.currentStock} {item.unit} left)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Log Date */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Received Date
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Calendar className="w-4 h-4" />
                    </span>
                    <input
                      id="inward-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Quantity */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Quantity Received <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Boxes className="w-4 h-4" />
                    </span>
                    <input
                      id="inward-qty-input"
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 50"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                  {activeItem && (
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Units are measured in: <span className="font-semibold">{activeItem.unit}</span>
                    </p>
                  )}
                </div>

                {/* Supply Supplier */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Supplier Organization <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Truck className="w-4 h-4" />
                    </span>
                    <input
                      id="inward-supplier-input"
                      type="text"
                      required
                      placeholder="e.g. Logitech Wholesale Inc"
                      value={supplier}
                      onChange={(e) => setSupplier(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Unit Cost */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Unit Acquisition Cost ($)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <DollarSign className="w-4 h-4" />
                    </span>
                    <input
                      id="inward-cost-input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Overwrite item preset price (optional)"
                      value={unitCost}
                      onChange={(e) => setUnitCost(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Visual calculation display */}
                {qty && (unitCost || (activeItem && activeItem.price)) && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl col-span-1 sm:col-span-2 flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Estimated Purchase Capital:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ${(parseInt(qty) * (parseFloat(unitCost) || (activeItem ? activeItem.price : 0))).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  id="inward-submit-button"
                  type="submit"
                  disabled={submitting || !sku}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded-xl shadow-xs transition-colors hover:shadow-md cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed select-none"
                >
                  {submitting ? "Writing to Master Sheet..." : "Acknowledge Inward Receipt"}
                </button>
              </div>

            </form>
          ) : (
            // OUTWARD FORM
            <form onSubmit={handleOutwardSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* SKU Select Dropdown */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Select Target SKU <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="outward-sku-select"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  >
                    <option value="">-- Choose Stock Profile --</option>
                    {items.map(item => (
                      <option key={item.sku} value={item.sku} disabled={item.currentStock <= 0}>
                        {item.sku} - {item.name} ({item.currentStock} {item.unit} available) {item.currentStock <= 0 ? "[OUT OF STOCK]" : ""}
                      </option>
                    ))}
                  </select>
                  {activeItem && (
                    <p className={`text-[10px] mt-1 ${activeItem.currentStock <= activeItem.minLevel ? 'text-amber-600 font-medium' : 'text-slate-500'}`}>
                      Safety Threshold Alert: {activeItem.currentStock <= activeItem.minLevel ? `${activeItem.currentStock} left (Reorder point: ${activeItem.minLevel})` : `${activeItem.currentStock} available`}
                    </p>
                  )}
                </div>

                {/* Log Date */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Dispatch Date
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Calendar className="w-4 h-4" />
                    </span>
                    <input
                      id="outward-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Quantity */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Dispatch Quantity <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Boxes className="w-4 h-4" />
                    </span>
                    <input
                      id="outward-qty-input"
                      type="number"
                      required
                      min="1"
                      placeholder="Quantity to deduct"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                  {activeItem && (
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Available Stock Level: <span className="font-semibold text-slate-700">{activeItem.currentStock} {activeItem.unit}</span>
                    </p>
                  )}
                </div>

                {/* Destination Customer */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Customer / Department Destination <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <Building className="w-4 h-4" />
                    </span>
                    <input
                      id="outward-customer-input"
                      type="text"
                      required
                      placeholder="e.g. Acme Corp, Dept Floor 2"
                      value={customer}
                      onChange={(e) => setCustomer(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Dispatched Unit Price value (Selling Price) */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Unit Dispatch Price ($)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <DollarSign className="w-4 h-4" />
                    </span>
                    <input
                      id="outward-price-input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Suggested: Price + 20% margin"
                      value={unitSalePrice}
                      onChange={(e) => setUnitSalePrice(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Dispatch Purpose type description */}
                <div className="space-y-1.5 col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Dispatch Purpose / Category
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  >
                    <option value="Direct Client Sale">Direct Client Sale</option>
                    <option value="Internal Office Supply">Internal Office Supply</option>
                    <option value="Equipment Handout">Equipment Handout</option>
                    <option value="Product Demonstration Sample">Product Demonstration Sample</option>
                    <option value="Damage / Loss Write-Off">Damage / Loss Write-Off</option>
                  </select>
                </div>

                {/* Estimation box */}
                {qty && (unitSalePrice || (activeItem && activeItem.price)) && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl col-span-1 sm:col-span-2 flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium font-sans">Calculated Total Sale Value:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ${(parseInt(qty) * (parseFloat(unitSalePrice) || (activeItem ? activeItem.price * 1.2 : 0))).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  id="outward-submit-button"
                  type="submit"
                  disabled={submitting || !sku}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs rounded-xl shadow-xs transition-all hover:shadow-md cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed select-none"
                >
                  {submitting ? "Updating Master Sheets..." : "Approve Outward Shipment"}
                </button>
              </div>

            </form>
          )}

        </div>

      </div>

      {/* Real-time sync logs and recent journals side audit panel */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Real-time Inward receipts journal */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col max-h-[300px]">
          <div className="mb-3.5 flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Recent Inward Receipts
            </h4>
            <span className="text-[10px] font-semibold text-slate-500 font-mono">Excel Page 2</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {inwardList.length === 0 ? (
              <div className="text-[11px] text-slate-400 text-center py-6">
                No inward receipts registered.
              </div>
            ) : (
              inwardList.slice(0, 5).map(rec => (
                <div key={rec.id} className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-1.5 hover:border-slate-300 transition-colors">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-indigo-700 font-mono">{rec.id}</span>
                    <span className="text-slate-400 font-mono text-[10px]">{rec.date}</span>
                  </div>
                  <div className="text-xs text-slate-800 font-medium">
                    Added <span className="font-bold text-slate-900">{rec.quantity}</span> of <span className="font-mono text-indigo-900">{rec.sku}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Vendor: {rec.supplier}</span>
                    <span>Val: ${rec.totalValue.toFixed(2)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Real-time Dispatched outward stock audit */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col max-h-[500px]">
          <div className="mb-3.5 flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              Recent Outward Dispatch Logs
            </h4>
            <span className="text-[10px] font-semibold text-slate-500 font-mono">Excel Page 3</span>
          </div>

          {/* Search and Filters */}
          <div className="mb-3.5 space-y-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={outwardSearch}
                onChange={(e) => setOutwardSearch(e.target.value)}
                placeholder="Search SKU, customer, or purpose..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
              />
              {outwardSearch && (
                <button
                  type="button"
                  onClick={() => setOutwardSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-xs"
                >
                  ×
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => setOutwardFilter("all")}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition-all cursor-pointer ${
                  outwardFilter === "all"
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                All ({outwardList.length})
              </button>
              <button
                type="button"
                onClick={() => setOutwardFilter("cart")}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                  outwardFilter === "cart"
                    ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                    : "bg-purple-50 text-purple-700 border-purple-100 hover:bg-purple-100"
                }`}
              >
                <ShoppingCart className="w-3 h-3" /> Cart Dispatches ({outwardList.filter(r => r.purpose && (r.purpose.toLowerCase().includes("combined") || r.purpose.toLowerCase().includes("cart"))).length})
              </button>
              <button
                type="button"
                onClick={() => setOutwardFilter("manual")}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition-all cursor-pointer ${
                  outwardFilter === "manual"
                    ? "bg-slate-700 text-white border-slate-700 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                Individual Direct ({outwardList.filter(r => !r.purpose || (!r.purpose.toLowerCase().includes("combined") && !r.purpose.toLowerCase().includes("cart"))).length})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[350px]">
            {filteredOutwardList.length === 0 ? (
              <div className="text-[11px] text-slate-400 text-center py-6 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                No matching outward dispatches found.
              </div>
            ) : (
              filteredOutwardList.map(rec => {
                const isCart = rec.purpose && (
                  rec.purpose.toLowerCase().includes("combined") || 
                  rec.purpose.toLowerCase().includes("cart")
                );

                return (
                  <div 
                    key={rec.id} 
                    className={`p-3 border rounded-xl space-y-1.5 transition-colors ${
                      isCart 
                        ? "bg-purple-55/35 border-purple-100 hover:bg-purple-55/65" 
                        : "bg-slate-50 border-slate-150 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-semibold font-mono text-[10px] px-1 rounded ${
                          isCart 
                            ? "bg-purple-100 text-purple-800" 
                            : "bg-indigo-50 text-indigo-700"
                        }`}>{rec.id}</span>
                        {isCart && (
                          <span className="flex items-center gap-0.5 text-[9px] font-black text-purple-700 bg-purple-100/50 px-1 py-0.5 rounded border border-purple-200">
                            <ShoppingCart className="w-2.5 h-2.5" /> Cart Log
                          </span>
                        )}
                      </div>
                      <span className="text-slate-400 font-mono text-[10px]">{rec.date}</span>
                    </div>
                    <div className="text-xs text-slate-800 font-medium leading-relaxed">
                      Deducted <span className="font-bold text-slate-900 bg-slate-200/50 px-1 py-0.5 rounded">{rec.quantity}</span> of{" "}
                      <span className="font-bold text-slate-900">{rec.name || rec.sku}</span>{" "}
                      <span className="font-mono text-[9px] text-slate-400">({rec.sku})</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                      <span>Dest: <span className="font-semibold text-slate-750">{rec.customer}</span></span>
                      <span>Val: <span className="font-mono font-semibold">${rec.totalValue.toFixed(2)}</span></span>
                    </div>
                    {rec.purpose && (
                      <div className="flex items-center gap-1.5 text-[9px] text-slate-500 border-t border-slate-100 pt-1">
                        <FileText className="w-3 h-3 text-slate-450 shrink-0" />
                        <span className="truncate">Memo: {rec.purpose}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
