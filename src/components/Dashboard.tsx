import { useState, useMemo } from "react";
import { 
  TrendingUp, 
  ArrowDownLeft, 
  ArrowUpRight, 
  AlertTriangle, 
  Boxes, 
  DollarSign, 
  Calendar,
  Layers,
  Inbox,
  Share2,
  Search,
  X,
  Plus,
  Minus
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  Legend
} from "recharts";
import { InventoryItem, InwardRecord, OutwardRecord } from "../types";

interface DashboardProps {
  items: InventoryItem[];
  inward: InwardRecord[];
  outward: OutwardRecord[];
  userRole: "admin" | "staff";
  onNavigateToStock: () => void;
  onNavigateToInward: () => void;
  onNavigateToOutward: () => void;
  onTriggerAction: (action: "inward" | "outward", targetSku: string) => void;
}

export default function Dashboard({ 
  items, 
  inward, 
  outward, 
  userRole,
  onNavigateToStock,
  onNavigateToInward,
  onNavigateToOutward,
  onTriggerAction 
}: DashboardProps) {
  
  const [searchQuery, setSearchQuery] = useState("");

  // Filter items matching name, SKU value, or category
  const searchedItems = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return items.filter(item => 
      item.sku.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      (item.category && item.category.toLowerCase().includes(q))
    );
  }, [items, searchQuery]);
  
  // 1. Calculate General Aggregated Stats
  const stats = useMemo(() => {
    let totalStockVal = 0;
    let lowStockCount = 0;
    
    items.forEach(item => {
      totalStockVal += (item.currentStock * item.price);
      if (item.currentStock <= item.minLevel) {
        lowStockCount++;
      }
    });

    const totalInwardQty = inward.reduce((acc, rec) => acc + rec.quantity, 0);
    const totalOutwardQty = outward.reduce((acc, rec) => acc + rec.quantity, 0);

    return {
      totalItems: items.length,
      totalValuation: totalStockVal,
      lowStockAlerts: lowStockCount,
      totalInwardCount: inward.length,
      totalInwardUnits: totalInwardQty,
      totalOutwardCount: outward.length,
      totalOutwardUnits: totalOutwardQty
    };
  }, [items, inward, outward]);

  // 2. Prepare Category valuation chart data
  const categoryChartData = useMemo(() => {
    const map: Record<string, { name: string; value: number; count: number }> = {};
    items.forEach(item => {
      const cat = item.category || "General";
      if (!map[cat]) {
        map[cat] = { name: cat, value: 0, count: 0 };
      }
      map[cat].value += (item.currentStock * item.price);
      map[cat].count += item.currentStock;
    });
    return Object.values(map).sort((a,b) => b.value - a.value);
  }, [items]);

  // 3. Prepare timeline chart data (Group transactions by date)
  const timelineChartData = useMemo(() => {
    const datesMap: Record<string, { date: string; Inward: number; Outward: number }> = {};
    
    // Process last 10 inward logs
    inward.slice(0, 15).forEach(rec => {
      const d = rec.date || "Unknown";
      if (!datesMap[d]) {
        datesMap[d] = { date: d, Inward: 0, Outward: 0 };
      }
      datesMap[d].Inward += rec.quantity;
    });

    // Process last 10 outward logs
    outward.slice(0, 15).forEach(rec => {
      const d = rec.date || "Unknown";
      if (!datesMap[d]) {
        datesMap[d] = { date: d, Inward: 0, Outward: 0 };
      }
      datesMap[d].Outward += rec.quantity;
    });

    // Sort by chronological date
    return Object.values(datesMap)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-10); // Take last 10 trend points
  }, [inward, outward]);

  // 4. Low Stock Alarms list
  const lowStockItems = useMemo(() => {
    return items.filter(item => item.currentStock <= item.minLevel);
  }, [items]);

  // Styling custom palette
  const CHART_COLORS = ["#6366f1", "#06b6d4", "#f59e0b", "#10b981", "#ec4899", "#8b5cf6"];

  return (
    <div className="space-y-8 animate-fadeIn font-sans">
      
      {/* 1. Header Meta Title Dashboard */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Real-Time Core Dashboard</h1>
          <p className="text-slate-500 text-sm">Cloud-synchronized real-time statistics and stock turnover metrics</p>
        </div>
        <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 text-indigo-700 px-3.5 py-1.5 rounded-full text-xs font-semibold self-start sm:self-auto">
          <TrendingUp className="w-4 h-4 text-indigo-500" />
          Cloud Synchronized
        </div>
      </div>

      {/* 1.5. Dynamic Dashboard Stock Finder & Dispatch search bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs transition-all space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">Dashboard Stock lookup</h3>
            <p className="text-slate-500 text-[11px]">Real-time search across SKU codes, item names, or categories</p>
          </div>
          <div className="text-[11px] text-slate-400 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 text-right font-mono self-start md:self-auto">
            Catalog: {items.length} total SKUs
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search catalog by Item Name, unique SKU code, or category..."
            className="w-full pl-11 pr-10 py-3 bg-slate-50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100/50 rounded-xl text-xs transition-all outline-none text-slate-800 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-full transition-colors"
              title="Clear inquiry"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Live Search Output Grid */}
        {searchQuery.trim() !== "" && (
          <div className="pt-2 animate-fadeIn">
            {searchedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200/80">
                <Search className="w-6 h-6 text-slate-300 stroke-1 mb-2" />
                <p className="text-xs font-semibold text-slate-700">No matching SKUs found</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Double check the spelling or category query</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                  <span>Search results ({searchedItems.length} matched)</span>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded">Catalog hit</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {searchedItems.map(item => {
                    const isLowStock = item.currentStock <= item.minLevel;
                    const isOutOfStock = item.currentStock === 0;

                    return (
                      <div 
                        key={item.sku} 
                        className="bg-slate-50/60 hover:bg-slate-50 border border-slate-100 hover:border-slate-300/80 p-3.5 rounded-xl space-y-3 transition-all relative flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-200/60 px-1.5 py-0.5 rounded">
                              {item.sku}
                            </span>
                            {isOutOfStock ? (
                              <span className="text-[9px] font-bold text-red-650 bg-red-50/80 border border-red-200 px-1.5 py-0.5 rounded-full">
                                Out of Stock
                              </span>
                            ) : isLowStock ? (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50/80 border border-amber-200 px-1.5 py-0.5 rounded-full">
                                Low Stock Alert
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50/80 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                                Safe Limit
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5">
                            <h4 className="text-xs font-semibold text-slate-900 line-clamp-1" title={item.name}>
                              {item.name}
                            </h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {item.category || "General"} • ${item.price.toFixed(2)} / {item.unit}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                          <div className="flex flex-col">
                            <span className="text-[9px] text-slate-400 uppercase tracking-tight font-semibold">Live Stock</span>
                            <span className={`text-sm font-bold font-mono ${isOutOfStock ? 'text-red-650' : 'text-slate-800'}`}>
                              {item.currentStock} <span className="text-[10px] font-normal text-slate-500">{item.unit}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {userRole === "admin" ? (
                              <button
                                onClick={() => {
                                  onTriggerAction("inward", item.sku);
                                }}
                                title="Quick Log Inward Receipt"
                                className="p-1 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 text-[10px] font-semibold rounded-lg flex items-center gap-0.5 transition-colors cursor-pointer border border-indigo-150"
                              >
                                <Plus className="w-3" /> Inward
                              </button>
                            ) : (
                              <span className="p-1 px-2 bg-slate-100 text-slate-400 text-[9px] font-medium rounded-lg border border-slate-200/55 flex items-center gap-0.5" title="Admin only permission required">
                                🔐 Staff View
                              </span>
                            )}
                            <button
                              onClick={() => {
                                onTriggerAction("outward", item.sku);
                              }}
                              title="Quick Log Outward Dispatch"
                              className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 hover:text-slate-900 text-[10px] font-semibold rounded-lg flex items-center gap-0.5 transition-colors cursor-pointer border border-slate-200"
                            >
                              <Minus className="w-3 h-3" /> Export
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Grid Key Value Metrics Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Metric Card: Total Asset Valuation */}
        <div 
          onClick={onNavigateToStock}
          className="bg-white border border-slate-200 hover:border-slate-300 p-6 rounded-2xl shadow-xs transition-all hover:shadow-md cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Asset Value</span>
            <span className="p-2.5 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
              <DollarSign className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 font-sans tracking-tight">
              ${stats.totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
              <Boxes className="w-3.5 h-3.5" />
              Spread across {stats.totalItems} distinct SKU categories
            </p>
          </div>
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>

        {/* Metric Card: Low Stock Alerts */}
        <div 
          onClick={onNavigateToStock}
          className="bg-white border border-slate-200 hover:border-slate-300 p-6 rounded-2xl shadow-xs transition-all hover:shadow-md cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 font-sans">Reorder Alarms</span>
            <span className={`p-2.5 rounded-xl transition-colors ${stats.lowStockAlerts > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-500'}`}>
              <AlertTriangle className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className={`text-2xl font-bold font-sans tracking-tight ${stats.lowStockAlerts > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
              {stats.lowStockAlerts}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5">
              Items currently at or below minimum safety levels
            </p>
          </div>
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-amber-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>

        {/* Metric Card: Inbound Receipts */}
        <div 
          onClick={onNavigateToInward}
          className="bg-white border border-slate-200 hover:border-slate-300 p-6 rounded-2xl shadow-xs transition-all hover:shadow-md cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Inward Records</span>
            <span className="p-2.5 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
              <ArrowDownLeft className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 font-sans tracking-tight">
              +{stats.totalInwardUnits}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
              <Inbox className="w-3.5 h-3.5" />
              Logged across {stats.totalInwardCount} delivery operations
            </p>
          </div>
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>

        {/* Metric Card: Outbound Shipments */}
        <div 
          onClick={onNavigateToOutward}
          className="bg-white border border-slate-200 hover:border-slate-300 p-6 rounded-2xl shadow-xs transition-all hover:shadow-md cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Outward Shipments</span>
            <span className="p-2.5 bg-slate-50 text-slate-700 rounded-xl group-hover:bg-rose-50 group-hover:text-rose-600 transition-colors">
              <ArrowUpRight className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900 font-sans tracking-tight">
              -{stats.totalOutwardUnits}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5" />
              Moved through {stats.totalOutwardCount} dispatch shipments
            </p>
          </div>
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>

      </div>

      {/* 3. Analytics Charts Split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Timeline Trends Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs lg:col-span-3 flex flex-col min-h-[360px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 text-base">Inward & Outward Activity Profile</h3>
              <p className="text-slate-500 text-xs">Real-time daily flow of inward stock items vs dispatched units</p>
            </div>
            <span className="p-1 px-2.5 bg-slate-100 rounded-lg text-[10px] font-mono text-slate-600 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Chronological
            </span>
          </div>

          <div className="flex-1 w-full min-h-[250px]">
            {timelineChartData.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-sm py-12">
                No stock movement activity registered yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={timelineChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorInward" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.01}/>
                    </linearGradient>
                    <linearGradient id="colorOutward" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", borderRadius: "12px", border: "none", color: "#f8fafc" }}
                    labelStyle={{ fontWeight: "bold", fontSize: "11px" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "12px" }} />
                  <Area type="monotone" dataKey="Inward" stroke="#10b981" fillOpacity={1} fill="url(#colorInward)" strokeWidth={2} name="Inward (Units Received)" />
                  <Area type="monotone" dataKey="Outward" stroke="#ef4444" fillOpacity={1} fill="url(#colorOutward)" strokeWidth={2} name="Outward (Units Dispatched)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Categories Distribution Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs lg:col-span-2 flex flex-col min-h-[360px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 text-base">Valuation By Category</h3>
              <p className="text-slate-500 text-xs">Distribution of capital asset values ($) across levels</p>
            </div>
            <span className="p-1 px-2.5 bg-slate-100 rounded-lg text-[10px] font-mono text-slate-600 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Category
            </span>
          </div>

          <div className="flex-1 w-full min-h-[250px]">
            {categoryChartData.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs py-12">
                No category data available. Download default Excel template.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={categoryChartData} layout="vertical" margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <Tooltip 
                    formatter={(v: any) => [`$${parseFloat(v).toFixed(2)}`, 'Asset Capital']}
                    contentStyle={{ backgroundColor: "#1e293b", borderRadius: "12px", border: "none", color: "#f8fafc" }}
                  />
                  <Bar dataKey="value" fill="#6366f1" radius={[0, 6, 6, 0]} maxBarSize={28}>
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* 4. Real-time Danger Stock Reorder Section */}
      {lowStockItems.length > 0 && (
        <div className="bg-amber-500/5 border border-amber-500/15 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-amber-500/10 text-amber-600 rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm">Action Required: Low Stock Warnings</h3>
              <p className="text-slate-500 text-xs mt-0.5">The following items have dipped below their safety threshold and require replenishment</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-200/65 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="py-2.5 font-semibold">SKU Code</th>
                  <th className="py-2.5 font-semibold">Item Name</th>
                  <th className="py-2.5 font-semibold">Category</th>
                  <th className="py-2.5 font-semibold text-center">Safety Point</th>
                  <th className="py-2.5 font-semibold text-right">Available stock</th>
                  <th className="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockItems.map(item => (
                  <tr key={item.sku} className="group hover:bg-slate-50/50">
                    <td className="py-2.5 font-mono font-medium text-slate-700">{item.sku}</td>
                    <td className="py-2.5 font-medium text-slate-900">{item.name}</td>
                    <td className="py-2.5 text-slate-500">{item.category}</td>
                    <td className="py-2.5 text-center text-slate-500 font-mono">{item.minLevel} {item.unit}</td>
                    <td className="py-2.5 text-right font-semibold text-red-600 font-mono">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded">
                        REORDER
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
