import React, { useState, useMemo } from "react";
import { 
  Search, 
  Filter, 
  Plus, 
  ArrowDownLeft, 
  ArrowUpRight, 
  AlertTriangle,
  FileCheck,
  Check,
  X,
  PlusCircle,
  Tag,
  Edit2,
  Trash2,
  ShoppingCart
} from "lucide-react";
import { InventoryItem } from "../types";

interface StockListProps {
  items: InventoryItem[];
  userRole: "admin" | "staff";
  categories: string[];
  onCreateItem: (item: Partial<InventoryItem>) => Promise<void>;
  onDeleteItem: (sku: string) => Promise<void>;
  onCreateCategory: (categoryName: string) => Promise<void>;
  onDeleteCategory: (categoryName: string) => Promise<void>;
  onUpdateSafeLimit: (sku: string, minLevel: number) => Promise<void>;
  onTriggerAction: (action: "inward" | "outward", sku: string) => void;
  onAddToCart: (item: InventoryItem) => void;
}

export default function StockList({ 
  items, 
  userRole, 
  categories, 
  onCreateItem, 
  onDeleteItem, 
  onCreateCategory, 
  onDeleteCategory, 
  onUpdateSafeLimit, 
  onTriggerAction,
  onAddToCart
}: StockListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Deletion inline status
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDeleteSku, setConfirmDeleteSku] = useState<string | null>(null);
  const [itemDeletingState, setItemDeletingState] = useState<string | null>(null);
  const [itemDeleteError, setItemDeleteError] = useState<string | null>(null);

  // Safety level inline editing states
  const [editingSku, setEditingSku] = useState<string | null>(null);
  const [tempMinLevel, setTempMinLevel] = useState<string>("");
  const [editingError, setEditingError] = useState<string | null>(null);
  const [updatingSku, setUpdatingSku] = useState<string | null>(null);
  
  // New Item State Form
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [minLevel, setMinLevel] = useState("10");
  const [price, setPrice] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);

  // Dynamic dynamic category registration states
  const [showAddCategoryInline, setShowAddCategoryInline] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Merge items' actual categories with server-defined custom categories
  const dynamicCategories = useMemo(() => {
    const list = new Set<string>();
    if (categories && Array.isArray(categories)) {
      categories.forEach(c => {
        if (c) list.add(c);
      });
    }
    items.forEach(item => {
      if (item.category) list.add(item.category);
    });
    return ["All", ...Array.from(list)];
  }, [categories, items]);

  // Search/Filter matching operations
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchSearch = 
        item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchCategory = selectedCategory === "All" || item.category === selectedCategory;
      
      return matchSearch && matchCategory;
    });
  }, [items, searchQuery, selectedCategory]);

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      setCategoryError("Name cannot be empty");
      return;
    }
    setCategorySubmitting(true);
    setCategoryError(null);
    try {
      await onCreateCategory(newCatName.trim());
      setNewCatName("");
      setShowAddCategoryInline(false);
    } catch (err: any) {
      setCategoryError(err.message || "Failed to add category");
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku || !name || !category) {
      setFormError("SKU code, name, and category of the item cannot be empty.");
      return;
    }

    setLoading(true);
    setFormError(null);

    try {
      await onCreateItem({
        sku: sku.trim(),
        name: name.trim(),
        category: category.trim(),
        unit: unit.trim() || "pcs",
        minLevel: parseInt(minLevel) || 0,
        price: parseFloat(price) || 0
      });
      
      // Reset form on success
      setSku("");
      setName("");
      setCategory("");
      setUnit("pcs");
      setMinLevel("10");
      setPrice("0");
      setShowAddForm(false);
    } catch (err: any) {
      setFormError(err.message || "Failed to create new item definition. The SKU might already exist.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* 1. Header controls and actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Consolidated Inventory Journal</h2>
          <p className="text-slate-500 text-xs">Manage item registry specifications and locate real-time stock balances</p>
        </div>
        
        {userRole === "admin" ? (
          <button
            id="btn-open-add-sku-form"
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl hover:shadow-indigo-500/10 hover:shadow-lg focus:outline-none cursor-pointer self-start sm:self-auto transition-all"
          >
            {showAddForm ? (
              <>
                <X className="w-4 h-4" /> Close Profile Form
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Create New SKU Definition
              </>
            )}
          </button>
        ) : (
          <div className="flex items-center gap-1.5 text-slate-400 bg-slate-100 hover:bg-slate-200/60 border border-slate-200 text-xs px-3.5 py-2 font-medium rounded-xl transition-all select-none">
            🔐 Registry Access Locked
          </div>
        )}
      </div>

      {/* 2. New SKU Addition Drawer Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-slate-900 p-6 rounded-2xl border border-slate-800 text-white shadow-xl space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-indigo-400" /> Defining New Inventory SKU
            </h3>
            <span className="text-[10px] text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full font-mono uppercase">
              Authenticated: {userRole}
            </span>
          </div>

          {formError && (
            <div className="p-3 bg-red-500/15 border border-red-500/30 text-red-200 text-xs rounded-xl">
              ✕ {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-300">
                SKU Identifier Code <span className="text-red-400">*</span>
              </label>
              <input
                id="sku-input-field"
                type="text"
                required
                placeholder="e.g. TEC-004, OFF-100"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-300">
                Comprehensive Item Name <span className="text-red-400">*</span>
              </label>
              <input
                id="name-input-field"
                type="text"
                required
                placeholder="e.g. Dell Monitor 32"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-300">
                Department Category <span className="text-red-400">*</span>
              </label>
              <input
                id="category-input-field"
                type="text"
                required
                placeholder="e.g. Electronics, Accessories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                disabled={loading}
              />
              {/* Categories Suggestions */}
              <div className="flex gap-1.5 flex-wrap mt-1">
                {dynamicCategories.filter(c => c !== "All").slice(0, 8).map(catName => (
                  <button
                    key={catName}
                    type="button"
                    onClick={() => setCategory(catName)}
                    className="text-[10px] text-slate-400 hover:text-white bg-slate-800/60 px-1.5 py-0.5 rounded transition-all cursor-pointer"
                  >
                    {catName}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-300">
                Unit of Measure
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                disabled={loading}
              >
                <option value="pcs">Pieces (pcs)</option>
                <option value="boxes">Boxes (boxes)</option>
                <option value="kg">Kilograms (kg)</option>
                <option value="liters">Liters (liters)</option>
                <option value="packs">Packs (packs)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-300">
                Safety Stock Level (Min Level)
              </label>
              <input
                id="min-level-field"
                type="number"
                min="0"
                required
                value={minLevel}
                onChange={(e) => setMinLevel(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-300">
                Estimated Unit Cost Price ($)
              </label>
              <input
                id="price-field"
                type="number"
                min="0"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                disabled={loading}
              />
            </div>

          </div>

          <div className="flex justify-end pt-3 gap-2.5 border-t border-slate-800/80">
            <button
              id="btn-cancel-add-sku"
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer select-none transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              id="btn-save-sku"
              type="submit"
              className="px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              disabled={loading}
            >
              {loading ? "Saving to Excel Database..." : "Publish Inventory SKU Profile"}
            </button>
          </div>
        </form>
      )}

      {/* 3. Search and filter query controller */}
      <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        
        {/* Text Match Input */}
        <div className="relative w-full md:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            id="sku-search-input"
            type="text"
            placeholder="Search by SKU code, item profile name, or labels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Category filtering tags */}
        <div className="flex items-center gap-2.5 w-full md:w-auto overflow-x-auto pb-1.5 md:pb-0 scrollbar-none">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Filter:</span>
          
          <div className="flex gap-1.5 items-center">
            {dynamicCategories.map((catName) => {
              const isDeletingThis = deletingCategory === catName;
              return (
                <div 
                  key={catName} 
                  className={`flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/60 border border-slate-200/50 p-1.5 rounded-xl shrink-0 group/cat transition-all relative ${
                    isDeletingThis ? "border-red-200 bg-red-50/30" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isDeletingThis) {
                        setSelectedCategory(catName);
                      }
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-lg whitespace-nowrap cursor-pointer transition-all font-semibold ${
                      selectedCategory === catName
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-800"
                    }`}
                    disabled={isDeletingThis}
                  >
                    {catName}
                  </button>

                  {userRole === "admin" && catName !== "All" && (
                    <div className="flex items-center">
                      {isDeletingThis ? (
                        <div className="flex items-center gap-1 bg-red-50 px-1.5 py-0.5 rounded-lg border border-red-200 text-[10px] select-none animate-fadeIn">
                          <span className="text-red-700 font-bold mr-0.5">Delete?</span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await onDeleteCategory(catName);
                                if (selectedCategory === catName) {
                                  setSelectedCategory("All");
                                }
                                setDeletingCategory(null);
                              } catch (err: any) {
                                setDeleteError(err.message || "Failed");
                              }
                            }}
                            className="p-0.5 text-red-600 hover:bg-red-100 rounded transition-colors cursor-pointer"
                            title="Confirm deletion"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCategory(null)}
                            className="p-0.5 text-slate-500 hover:bg-slate-150 rounded transition-colors cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingCategory(catName);
                            setDeleteError(null);
                          }}
                          className="opacity-0 group-hover/cat:opacity-100 p-0.5 text-slate-400 hover:text-red-600 hover:bg-red-50/50 rounded-lg cursor-pointer transition-all ml-0.5 shrink-0"
                          title={`Delete ${catName} category`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {userRole === "admin" && (
              <div className="flex items-center gap-1.5 shrink-0 ml-1">
                {!showAddCategoryInline ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddCategoryInline(true);
                      setNewCatName("");
                      setCategoryError(null);
                    }}
                    className="text-[11px] px-2.5 py-1.5 rounded-xl border border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50/80 text-indigo-700 font-semibold flex items-center gap-1 cursor-pointer transition-all shrink-0"
                    title="Add dynamic custom category definition to database"
                  >
                    <Plus className="w-3 h-3" /> Add Category
                  </button>
                ) : (
                  <form onSubmit={handleCategorySubmit} className="flex items-center gap-1.5 bg-indigo-50/50 border border-indigo-150 p-1 rounded-xl shrink-0">
                    <input
                      type="text"
                      placeholder="New category..."
                      value={newCatName}
                      onChange={e => setNewCatName(e.target.value)}
                      className="px-2 py-0.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-md text-[10px] outline-none text-slate-800 w-28 font-semibold"
                      disabled={categorySubmitting}
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={categorySubmitting}
                      className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                      title="Save custom category"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddCategoryInline(false); setCategoryError(null); }}
                      className="p-1 text-slate-400 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </form>
                )}
                {categoryError && (
                  <span className="text-[10px] text-red-500 font-semibold px-1 whitespace-nowrap">{categoryError}</span>
                )}
                {deleteError && (
                  <span className="text-[10px] text-red-500 font-semibold px-1 whitespace-nowrap">{deleteError}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. The Inventory Grid Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead>
              <tr className="bg-slate-50 font-semibold border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-wider">
                <th className="p-4 font-bold">SKU Code</th>
                <th className="p-4 font-bold">Item Description</th>
                <th className="p-4 font-bold">Dept. Category</th>
                <th className="p-4 font-bold text-center">Safety Level</th>
                <th className="p-4 font-bold text-right">Unit Val ($)</th>
                <th className="p-4 font-bold text-right">Current Stock</th>
                <th className="p-4 font-bold text-right">Estimated Assets ($)</th>
                <th className="p-4 font-bold text-center">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                    No matching stock registry items found in the Excel database.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const valuation = item.currentStock * item.price;
                  const isLow = item.currentStock <= item.minLevel;

                  return (
                    <tr key={item.sku} className="group hover:bg-slate-50/50 transition-colors">
                      {/* SKU */}
                      <td className="p-4 font-mono font-semibold text-slate-900">
                        {item.sku}
                      </td>

                      {/* Name */}
                      <td className="p-4 font-medium text-slate-800">
                        <div>{item.name}</div>
                        {isLow && (
                          <div className="flex items-center gap-1 text-[10px] text-amber-600 mt-1 font-semibold">
                            <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                            Safety Alert: Near / below reorder point
                          </div>
                        )}
                      </td>

                      {/* Category */}
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-slate-150">
                          <Tag className="w-2.5 h-2.5 text-slate-400" />
                          {item.category}
                        </span>
                      </td>

                      {/* Min safety level */}
                      <td className="p-4 text-center font-mono">
                        {editingSku === item.sku ? (
                          <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={tempMinLevel}
                                onChange={(e) => setTempMinLevel(e.target.value)}
                                className="w-16 px-1.5 py-1 text-center bg-slate-900 text-white border border-slate-700 focus:border-indigo-500 rounded-md text-[11px] font-mono outline-none"
                                placeholder="Min"
                                autoFocus
                                disabled={updatingSku === item.sku}
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const parsedVal = parseInt(tempMinLevel);
                                  if (isNaN(parsedVal) || parsedVal < 0) {
                                    setEditingError("Must be >= 0");
                                    return;
                                  }
                                  setUpdatingSku(item.sku);
                                  setEditingError(null);
                                  try {
                                    await onUpdateSafeLimit(item.sku, parsedVal);
                                    setEditingSku(null);
                                  } catch (err: any) {
                                    setEditingError(err.message || "Failed");
                                  } finally {
                                    setUpdatingSku(null);
                                  }
                                }}
                                disabled={updatingSku === item.sku}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                title="Save Safety limit"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSku(null);
                                  setEditingError(null);
                                }}
                                disabled={updatingSku === item.sku}
                                className="p-1 text-slate-400 hover:bg-slate-100 rounded transition-colors"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {editingError && (
                              <span className="text-[9px] text-red-500 block font-sans whitespace-nowrap">{editingError}</span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1 group/edit">
                            <span className="text-slate-700 font-semibold">{item.minLevel}</span>
                            <span className="text-slate-400 text-[10px]">{item.unit}</span>
                            {userRole === "admin" && (
                              <button
                                onClick={() => {
                                  setEditingSku(item.sku);
                                  setTempMinLevel(String(item.minLevel));
                                  setEditingError(null);
                                }}
                                title="Click to adjust safety reorder limit"
                                className="opacity-0 group-hover/edit:opacity-100 p-0.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50 rounded transition-all cursor-pointer ml-1"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Cost price */}
                      <td className="p-4 text-right font-mono text-slate-500">
                        ${item.price.toFixed(2)}
                      </td>

                      {/* Real stock volume */}
                      <td className="p-4 text-right font-mono">
                        <span className={`font-semibold ${isLow ? 'text-red-600 font-bold bg-stretch' : 'text-slate-900'}`}>
                          {item.currentStock}
                        </span>
                        <span className="text-slate-400 text-[10px] ml-1 select-none">{item.unit}</span>
                      </td>

                      {/* Inventory Asset Valuation */}
                      <td className="p-4 text-right font-mono font-medium text-slate-900">
                        ${valuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Quick Logs shortcut triggers */}
                      <td className="p-4 text-center">
                        <div className="inline-flex justify-center gap-1.5">
                          {userRole === "admin" ? (
                            <button
                              id={`quick-inward-btn-${item.sku}`}
                              onClick={() => onTriggerAction("inward", item.sku)}
                              title="Log stock inward receipt"
                              className="p-1 px-2.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-100 hover:border-emerald-500 rounded-lg text-[10px] font-bold cursor-pointer hover:shadow-sm active:scale-95 transition-all flex items-center gap-1 shrink-0"
                            >
                              <ArrowDownLeft className="w-3.5 h-3.5" /> Inward
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-semibold bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
                              Outward-Only
                            </span>
                          )}
                          
                          <button
                            id={`quick-outward-btn-${item.sku}`}
                            onClick={() => onTriggerAction("outward", item.sku)}
                            title="Log stock outward dispatch"
                            disabled={item.currentStock <= 0}
                            className={`p-1 px-2.5 border rounded-lg text-[10px] font-bold hover:shadow-sm active:scale-95 transition-all flex items-center gap-1 shrink-0 ${
                              item.currentStock <= 0
                                ? "bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed opacity-45"
                                : "bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-100 hover:border-rose-500 cursor-pointer"
                            }`}
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" /> Outward
                          </button>

                          <button
                            type="button"
                            onClick={() => onAddToCart(item)}
                            title="Add item to combined outward dispatch cart"
                            disabled={item.currentStock <= 0}
                            className={`p-1 px-2.5 border rounded-lg text-[10px] font-bold hover:shadow-sm active:scale-95 transition-all flex items-center gap-1 shrink-0 ${
                              item.currentStock <= 0
                                ? "bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed opacity-45"
                                : "bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border-indigo-100 hover:border-indigo-500 cursor-pointer"
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" /> + Cart
                          </button>

                          {userRole === "admin" && (
                            <div className="flex items-center">
                              {confirmDeleteSku === item.sku ? (
                                <div className="flex flex-col items-end gap-1">
                                  <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg p-0.5 animate-fadeIn">
                                    <span className="text-[9px] text-red-700 font-bold px-1 select-none whitespace-nowrap">Delete SKU?</span>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        setItemDeletingState(item.sku);
                                        setItemDeleteError(null);
                                        try {
                                          await onDeleteItem(item.sku);
                                          setConfirmDeleteSku(null);
                                        } catch (err: any) {
                                          setItemDeleteError(err.message || "Failed to delete item profile");
                                        } finally {
                                          setItemDeletingState(null);
                                        }
                                      }}
                                      disabled={itemDeletingState === item.sku}
                                      className="p-0.5 text-emerald-600 hover:bg-emerald-100 rounded transition-colors cursor-pointer"
                                      title="Confirm permanent deletion of item definition"
                                    >
                                      <Check className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteSku(null);
                                        setItemDeleteError(null);
                                      }}
                                      disabled={itemDeletingState === item.sku}
                                      className="p-0.5 text-slate-400 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                                      title="Cancel"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  {itemDeleteError && (
                                    <div className="text-[9px] text-red-600 font-semibold max-w-[130px] leading-tight text-right break-words bg-red-50/50 p-1 border border-red-100 rounded-md">
                                      {itemDeleteError}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <>
                                  {item.currentStock > 0 ? (
                                    <button
                                      type="button"
                                      disabled
                                      className="p-1.5 bg-slate-50 text-slate-350 border border-slate-200 rounded-lg text-[10px] font-bold cursor-not-allowed opacity-50 flex items-center justify-center h-7 w-7 shrink-0"
                                      title={`Cannot delete model SKU: active stock remains (${item.currentStock} ${item.unit || "pcs"}). Dispatch or adjust stock to 0 first.`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteSku(item.sku);
                                        setItemDeleteError(null);
                                      }}
                                      className="p-1.5 bg-red-50 hover:bg-red-650 text-red-600 hover:text-white border border-red-150 hover:border-red-500 rounded-lg text-[10px] font-bold cursor-pointer hover:shadow-xs transition-all flex items-center justify-center h-7 w-7 shrink-0"
                                      title="Delete item SKU profile permanently"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
