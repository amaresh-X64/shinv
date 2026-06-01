import React, { useState, useRef } from "react";
import { 
  Download, 
  UploadCloud, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw, 
  FileSpreadsheet, 
  Info,
  Server,
  CloudLightning,
  Trash2
} from "lucide-react";
import { api } from "../utils/api";

interface ExcelSyncProps {
  onSyncCompleted: (items: any[], inward: any[], outward: any[], categories?: string[], pendingApprovals?: any[], userAccounts?: any[]) => void;
  itemsCount: number;
  inwardCount: number;
  outwardCount: number;
  userRole: "admin" | "staff";
}

export default function ExcelSync({ onSyncCompleted, itemsCount, inwardCount, outwardCount, userRole }: ExcelSyncProps) {
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Download raw spreadsheet from cloud
  const handleDownloadExcel = async () => {
    setDownloading(true);
    setMessage(null);
    try {
      const blob = await api.downloadExcelBlob();
      
      // Spawn local anchor link to run browser download
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.setAttribute("download", `Stock_Inventory_Master_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      
      // Housekeeping deletion
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      
      setMessage({ text: "Excel master workbook loaded and downloaded successfully!", isError: false });
    } catch (err: any) {
      setMessage({ text: err.message || "Failed downloading master inventory spreadsheet.", isError: true });
    } finally {
      setDownloading(false);
    }
  };

  // Process raw Excel spreadsheet file
  const processExcelFile = (file: File) => {
    if (!file) return;

    // Check mime structure
    const validExtensions = [".xlsx", ".xls", ".csv"];
    const fileExtension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    
    if (!validExtensions.includes(fileExtension)) {
      setMessage({ text: "Invalid format! Only Microsoft Excel (.xlsx, .xls) files are supported.", isError: true });
      return;
    }

    setUploading(true);
    setMessage(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const base64Result = e.target?.result as string;
        if (!base64Result) {
          throw new Error("Unable to read empty Excel spreadsheet content stream.");
        }

        // Post Base64 content to the server to synchronize databases
        const result = await api.uploadExcel(base64Result);
        
        // Notify parent state to update catalogs
        onSyncCompleted(result.items, result.inward, result.outward, result.categories, result.pendingApprovals, result.userAccounts);
        
        setMessage({ 
          text: `Synchronization complete! Updated ${result.items.length} stocks, ${result.inward.length} inward history logs, and ${result.outward.length} dispatch logs.`,
          isError: false 
        });
      } catch (err: any) {
        setMessage({ text: err.message || "Error syncing Excel. Check columns parameters correspond to database headers.", isError: true });
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };

    reader.onerror = () => {
      setMessage({ text: "Failure during browser local file binary reading.", isError: true });
      setUploading(false);
    };

    reader.readAsDataURL(file);
  };

  // Drag and Drop Zone event listeners map
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processExcelFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processExcelFile(e.target.files[0]);
    }
  };

  const triggerManualSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-8 font-sans">
      
      {/* Overview of Cloud Spreadsheet integration metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Excel Synchronization Center</h2>
          <p className="text-slate-500 text-xs">Acknowledge, download, or completely overwrite server-side inventories from Excel spreadsheets</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Master Export Section */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
              <Download className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Download Excel Database</h3>
            <p className="text-slate-500 text-xs">
              Export the current central cloud database as a fully-formatted Microsoft Excel (.xlsx) file. 
              The downloaded sheets represent:
            </p>
            <ul className="text-[11px] text-slate-600 space-y-1 font-sans pl-1.5 list-disc list-inside">
              <li>Sheet 1: <strong className="text-indigo-950">Current Stock</strong> valuation index</li>
              <li>Sheet 2: <strong className="text-indigo-950">Inward Records</strong> ledger register</li>
              <li>Sheet 3: <strong className="text-indigo-950">Outward Records</strong> log audits</li>
            </ul>
          </div>

          <button
            id="btn-download-excel"
            onClick={handleDownloadExcel}
            disabled={downloading}
            className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-xl hover:shadow-lg active:scale-98 transition-all cursor-pointer select-none"
          >
            {downloading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Regenerating Excel Master...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" /> Download master spreadsheet
              </>
            )}
          </button>
        </div>

        {/* Server State Audit */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-700 border border-slate-100">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm">Cloud Host Memory Sync</h3>
            <p className="text-slate-500 text-xs">Active server inventory structures currently synchronized live in real-time:</p>
          </div>

          <div className="space-y-2.5 pt-1.5 text-xs text-slate-600">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 font-sans">
              <span>Item Profiles (SKUs):</span>
              <span className="font-mono font-bold text-slate-900">{itemsCount} definitions</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 font-sans">
              <span>Total Inbound Deliveries:</span>
              <span className="font-mono font-bold text-slate-900">{inwardCount} processes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 font-sans">
              <span>Total Dispatched Outwards:</span>
              <span className="font-mono font-bold text-slate-900">{outwardCount} shipments</span>
            </div>
          </div>

          <div className="p-2.5 bg-indigo-500/5 rounded-xl border border-indigo-500/10 text-[10px] text-slate-500 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <span>Any warehouse worker updates the database instantly, rewriting the master file permanently.</span>
          </div>
        </div>

        {/* Drag Drop Excel Upload Sync Zone */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
              <UploadCloud className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Synchronize & Upload Excel</h3>
            <p className="text-slate-500 text-xs">
              Upload a matching Microsoft Excel file (.xlsx) to completely overwrite the cloud database with your desktop spreadsheet entries dynamically.
            </p>
          </div>

          <div className="mt-4">
            <input
              id="excel-file-hidden-input"
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".xlsx,.xls,.csv"
              className="hidden"
              disabled={userRole !== "admin"}
            />
            
            {userRole === "admin" ? (
              <div
                id="excel-drag-drop-zone"
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerManualSelect}
                className={`p-5 rounded-xl border border-dashed flex flex-col items-center justify-center cursor-pointer text-center transition-all ${
                  dragActive
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50"
                }`}
              >
                <FileSpreadsheet className={`w-8 h-8 mb-2 ${dragActive ? 'text-indigo-500' : 'text-slate-400'}`} />
                <p className="text-[11px] font-bold text-slate-700">
                  {uploading ? "Parsing Worksheet..." : "Drag-and-Drop Excel Workbook"}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">or click to browse local files</p>
              </div>
            ) : (
              <div className="p-5 py-8 rounded-xl border border-slate-200 bg-slate-50 text-center flex flex-col items-center justify-center select-none">
                <FileSpreadsheet className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-[11px] font-bold text-slate-500">Upload Overwrites Locked</p>
                <p className="text-[9px] text-slate-400 mt-1 select-none">🔐 Changing raw database profiles requires Admin permissions</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Sync Status Logger Feedback */}
      {message && (
        <div className={`p-4 border rounded-2xl flex items-start gap-3 text-xs ${
          message.isError 
            ? "bg-red-500/5 border-red-500/15 text-red-800"
            : "bg-emerald-500/5 border-emerald-500/15 text-emerald-800"
        }`}>
          {message.isError ? (
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <h5 className="font-bold">{message.isError ? "Excel Processing Error" : "Spreadsheet Synchronized Successfully"}</h5>
            <p>{message.text}</p>
          </div>
        </div>
      )}

      {/* Instructional help on spreadsheet columns */}
      <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3.5">
        <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
          <CloudLightning className="w-4 h-4 text-amber-500" />
          Spreadsheet Headers Standard Format Reference Guide
        </h4>
        <p className="text-slate-500 text-[11px]">
          If you are uploading custom spreadsheet data to seed, make sure the workbook contains at least three distinct sheets named exactly as below with matching columns headers (capitalization-sensitive):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5 text-[10px] font-mono select-all">
          <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
            <div className="font-bold text-indigo-700 text-[11px] border-b pb-1">1. [Current Stock]</div>
            <div>SKU</div>
            <div>Item Name</div>
            <div>Category</div>
            <div>Current Stock</div>
            <div>Unit</div>
            <div>Min Level (Reorder Point)</div>
            <div>Unit Cost ($)</div>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
            <div className="font-bold text-emerald-700 text-[11px] border-b pb-1">2. [Inward Records]</div>
            <div>Inward ID</div>
            <div>Date</div>
            <div>SKU</div>
            <div>Item Name</div>
            <div>Quantity</div>
            <div>Supplier</div>
            <div>Unit Cost ($)</div>
            <div>Total Value ($)</div>
            <div>Logged By</div>
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
            <div className="font-bold text-rose-700 text-[11px] border-b pb-1">3. [Outward Records]</div>
            <div>Outward ID</div>
            <div>Date</div>
            <div>SKU</div>
            <div>Item Name</div>
            <div>Quantity</div>
            <div>Customer/Dept</div>
            <div>Unit Price ($)</div>
            <div>Total Value ($)</div>
            <div>Logged By</div>
            <div>Purpose</div>
          </div>
        </div>

      </div>

    </div>
  );
}
