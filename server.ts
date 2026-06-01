import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import * as XLSX from "xlsx";
import { InventoryItem, InwardRecord, OutwardRecord, UserSession, PendingApproval, UserAccount } from "./src/types";

// Dynamic user accounts setup
const DEFAULT_USERS: UserAccount[] = [
  { username: "admin", password: "admin123", role: "admin" },
  { username: "staff", password: "staff123", role: "staff" }
];


// Setup server and database path
const app = express();
const PORT = 3000;
const EXCEL_PATH = path.join(process.cwd(), "inventory.xlsx");

// Increase JSON limits for Excel upload
app.use(express.json({ limit: "20mb" }));

// Pre-seeded Default Data in case Excel doesn't exist
const DEFAULT_ITEMS: InventoryItem[] = [
  { sku: "TEC-001", name: "ThinkPad X1 Carbon", category: "Electronics", currentStock: 15, unit: "pcs", minLevel: 5, price: 1200 },
  { sku: "TEC-002", name: "Logitech MX Master 3S", category: "Accessories", currentStock: 42, unit: "pcs", minLevel: 10, price: 99 },
  { sku: "TEC-003", name: "Dell 27\" UltraSharp", category: "Electronics", currentStock: 8, unit: "pcs", minLevel: 4, price: 350 },
  { sku: "OFF-001", name: "Ergonomic Mesh Chair", category: "Furniture", currentStock: 3, unit: "pcs", minLevel: 5, price: 199 },
  { sku: "OFF-002", name: "Standing Desk Wood", category: "Furniture", currentStock: 12, unit: "pcs", minLevel: 3, price: 450 },
  { sku: "OFF-003", name: "Double Wall Coffee Mug", category: "Accessories", currentStock: 55, unit: "pcs", minLevel: 15, price: 15 }
];

const DEFAULT_INWARD: InwardRecord[] = [
  { id: "IN-1001", date: "2026-05-10", sku: "TEC-001", name: "ThinkPad X1 Carbon", quantity: 15, supplier: "Lenovo Distri", unitPrice: 1200, totalValue: 18000, loggedBy: "admin" },
  { id: "IN-1002", date: "2026-05-15", sku: "TEC-002", name: "Logitech MX Master 3S", quantity: 47, supplier: "Logitech US", unitPrice: 70, totalValue: 3290, loggedBy: "staff" },
  { id: "IN-1003", date: "2026-05-20", sku: "OFF-001", name: "Ergonomic Mesh Chair", quantity: 5, supplier: "Steelcase Inc", unitPrice: 150, totalValue: 750, loggedBy: "admin" },
  { id: "IN-1004", date: "2026-05-22", sku: "TEC-003", name: "Dell 27\" UltraSharp", quantity: 8, supplier: "Dell Asia", unitPrice: 350, totalValue: 2800, loggedBy: "staff" },
  { id: "IN-1005", date: "2026-05-23", sku: "OFF-002", name: "Standing Desk Wood", quantity: 12, supplier: "DeskMasters", unitPrice: 400, totalValue: 4800, loggedBy: "admin" },
  { id: "IN-1006", date: "2026-05-24", sku: "OFF-003", name: "Double Wall Coffee Mug", quantity: 55, supplier: "MugLand", unitPrice: 10, totalValue: 550, loggedBy: "staff" }
];

const DEFAULT_OUTWARD: OutwardRecord[] = [
  { id: "OUT-1001", date: "2026-05-22", sku: "TEC-001", name: "ThinkPad X1 Carbon", quantity: 2, customer: "Sagar Sharma", unitPrice: 1400, totalValue: 2800, loggedBy: "admin", purpose: "Client Sale" },
  { id: "OUT-1002", date: "2026-05-25", sku: "TEC-002", name: "Logitech MX Master 3S", quantity: 5, customer: "TechCorp Dept", unitPrice: 99, totalValue: 495, loggedBy: "staff", purpose: "Employee Welcome Kit" },
  { id: "OUT-1003", date: "2026-05-26", sku: "OFF-001", name: "Ergonomic Mesh Chair", quantity: 2, customer: "HQ Floor 3", unitPrice: 199, totalValue: 398, loggedBy: "admin", purpose: "Internal Office Move" }
];

// Helper to write database to Local excel sheet
function writeDatabaseToExcel(items: InventoryItem[], inward: InwardRecord[], outward: OutwardRecord[], categoriesList?: string[], pendingList?: PendingApproval[], usersList?: UserAccount[]) {
  try {
    const wb = XLSX.utils.book_new();

    // Map data nicely for spreadsheets (ensure columns are ordered elegantly)
    const currentStockSheet = XLSX.utils.json_to_sheet(
      items.map(item => ({
        "SKU": item.sku,
        "Item Name": item.name,
        "Category": item.category,
        "Current Stock": item.currentStock,
        "Unit": item.unit,
        "Min Level (Reorder Point)": item.minLevel,
        "Unit Cost ($)": item.price,
        "Total Valuation ($)": item.currentStock * item.price
      }))
    );

    const inwardSheet = XLSX.utils.json_to_sheet(
      inward.map(rec => ({
        "Inward ID": rec.id,
        "Date": rec.date,
        "SKU": rec.sku,
        "Item Name": rec.name,
        "Quantity": rec.quantity,
        "Supplier": rec.supplier,
        "Unit Cost ($)": rec.unitPrice,
        "Total Value ($)": rec.totalValue,
        "Logged By": rec.loggedBy
      }))
    );

    const outwardSheet = XLSX.utils.json_to_sheet(
      outward.map(rec => ({
        "Outward ID": rec.id,
        "Date": rec.date,
        "SKU": rec.sku,
        "Item Name": rec.name,
        "Quantity": rec.quantity,
        "Customer/Dept": rec.customer,
        "Unit Price ($)": rec.unitPrice,
        "Total Value ($)": rec.totalValue,
        "Logged By": rec.loggedBy,
        "Purpose": rec.purpose
      }))
    );

    const finalCategories = categoriesList || categories || Array.from(new Set(items.map(i => i.category).filter(Boolean)));
    const categoriesSheet = XLSX.utils.json_to_sheet(
      finalCategories.map(cat => ({
        "Category Name": cat
      }))
    );

    const activePending = pendingList || pendingApprovals || [];
    const pendingSheet = XLSX.utils.json_to_sheet(
      activePending.map(rec => ({
        "Approval ID": rec.id,
        "Date": rec.date,
        "Type": rec.type,
        "Customer/Dept": rec.customer,
        "Logged By": rec.loggedBy,
        "Status": rec.status,
        "Items JSON": JSON.stringify(rec.items),
        "Total Value ($)": rec.totalValue
      }))
    );

    const activeUsers = usersList || userAccounts || DEFAULT_USERS;
    const usersSheet = XLSX.utils.json_to_sheet(
      activeUsers.map(u => ({
        "Username": u.username,
        "Password": u.password || "",
        "Role": u.role
      }))
    );

    XLSX.utils.book_append_sheet(wb, currentStockSheet, "Current Stock");
    XLSX.utils.book_append_sheet(wb, inwardSheet, "Inward Records");
    XLSX.utils.book_append_sheet(wb, outwardSheet, "Outward Records");
    XLSX.utils.book_append_sheet(wb, categoriesSheet, "Categories");
    XLSX.utils.book_append_sheet(wb, pendingSheet, "Pending Approvals");
    XLSX.utils.book_append_sheet(wb, usersSheet, "User Accounts");

    XLSX.writeFile(wb, EXCEL_PATH);
    console.log("Excel Sync completed successfully at:", EXCEL_PATH);
  } catch (error) {
    console.error("Failed to write Excel DB:", error);
  }
}

// Helper to load database from Excel
function loadDatabaseFromExcel(): { items: InventoryItem[]; inward: InwardRecord[]; outward: OutwardRecord[]; categories: string[]; pendingApprovals: PendingApproval[]; userAccounts: UserAccount[] } {
  try {
    if (!fs.existsSync(EXCEL_PATH)) {
      console.log("Excel file not found. Seeding default inventory records...");
      const seededCats = Array.from(new Set(DEFAULT_ITEMS.map(i => i.category).filter(Boolean)));
      writeDatabaseToExcel(DEFAULT_ITEMS, DEFAULT_INWARD, DEFAULT_OUTWARD, seededCats, [], DEFAULT_USERS);
      return { items: DEFAULT_ITEMS, inward: DEFAULT_INWARD, outward: DEFAULT_OUTWARD, categories: seededCats, pendingApprovals: [], userAccounts: DEFAULT_USERS };
    }

    const wb = XLSX.readFile(EXCEL_PATH);

    // Parse current stock sheet
    const shStocks = wb.Sheets["Current Stock"];
    const stockRaw = XLSX.utils.sheet_to_json<any>(shStocks);
    const items: InventoryItem[] = stockRaw.map(row => ({
      sku: String(row["SKU"] || ""),
      name: String(row["Item Name"] || ""),
      category: String(row["Category"] || ""),
      currentStock: Number(row["Current Stock"] || 0),
      blank: "",
      unit: String(row["Unit"] || "pcs"),
      minLevel: Number(row["Min Level (Reorder Point)"] || 0),
      price: Number(row["Unit Cost ($)"] || 0)
    })).filter(i => i.sku);

    // Parse inward stock sheet
    const shInward = wb.Sheets["Inward Records"];
    const inwardRaw = XLSX.utils.sheet_to_json<any>(shInward);
    const inward: InwardRecord[] = inwardRaw.map(row => ({
      id: String(row["Inward ID"] || ""),
      date: String(row["Date"] || ""),
      sku: String(row["SKU"] || ""),
      name: String(row["Item Name"] || ""),
      quantity: Number(row["Quantity"] || 0),
      supplier: String(row["Supplier"] || ""),
      unitPrice: Number(row["Unit Cost ($)"] || 0),
      totalValue: Number(row["Total Value ($)"] || 0),
      loggedBy: String(row["Logged By"] || "")
    })).filter(rec => rec.id);

    // Parse outward stock sheet
    const shOutward = wb.Sheets["Outward Records"];
    const outwardRaw = XLSX.utils.sheet_to_json<any>(shOutward);
    const outward: OutwardRecord[] = outwardRaw.map(row => ({
      id: String(row["Outward ID"] || ""),
      date: String(row["Date"] || ""),
      sku: String(row["SKU"] || ""),
      name: String(row["Item Name"] || ""),
      quantity: Number(row["Quantity"] || 0),
      customer: String(row["Customer/Dept"] || ""),
      unitPrice: Number(row["Unit Price ($)"] || 0),
      totalValue: Number(row["Total Value ($)"] || 0),
      loggedBy: String(row["Logged By"] || ""),
      purpose: String(row["Purpose"] || "")
    })).filter(rec => rec.id);

    // Parse categories sheet
    let categoriesList: string[] = [];
    if (wb.Sheets["Categories"]) {
      const shCategories = wb.Sheets["Categories"];
      const catRaw = XLSX.utils.sheet_to_json<any>(shCategories);
      categoriesList = catRaw.map(row => String(row["Category Name"] || "")).filter(Boolean);
    }
    const itemCategories = items.map(i => i.category).filter(Boolean);
    categoriesList = Array.from(new Set([...categoriesList, ...itemCategories]));

    let pendingList: PendingApproval[] = [];
    if (wb.Sheets["Pending Approvals"]) {
      const shPending = wb.Sheets["Pending Approvals"];
      const pendingRaw = XLSX.utils.sheet_to_json<any>(shPending);
      pendingList = pendingRaw.map(row => {
        let parsedItems = [];
        try {
          parsedItems = JSON.parse(row["Items JSON"] || "[]");
        } catch (e) {
          parsedItems = [];
        }
        return {
          id: String(row["Approval ID"] || ""),
          date: String(row["Date"] || ""),
          type: String(row["Type"] || "single") as "single" | "bulk",
          customer: String(row["Customer/Dept"] || ""),
          loggedBy: String(row["Logged By"] || ""),
          status: String(row["Status"] || "pending") as "pending" | "approved" | "rejected",
          items: parsedItems,
          totalValue: Number(row["Total Value ($)"] || 0)
        };
      }).filter(rec => rec.id);
    }

    let loadedUsers: UserAccount[] = [];
    if (wb.Sheets["User Accounts"]) {
      const shUsers = wb.Sheets["User Accounts"];
      const usersRaw = XLSX.utils.sheet_to_json<any>(shUsers);
      loadedUsers = usersRaw.map(row => ({
        username: String(row["Username"] || "").trim(),
        password: String(row["Password"] || "").trim(),
        role: String(row["Role"] || "staff").trim().toLowerCase() === "admin" ? "admin" : "staff" as "admin" | "staff"
      })).filter(u => u.username);
    }

    if (loadedUsers.length === 0) {
      loadedUsers = [...DEFAULT_USERS];
    }

    return { items, inward, outward, categories: categoriesList, pendingApprovals: pendingList, userAccounts: loadedUsers };
  } catch (error) {
    console.error("Error loading Excel. Resetting to pre-seeded backup database:", error);
    const fallbackCats = Array.from(new Set(DEFAULT_ITEMS.map(i => i.category).filter(Boolean)));
    return { items: DEFAULT_ITEMS, inward: DEFAULT_INWARD, outward: DEFAULT_OUTWARD, categories: fallbackCats, pendingApprovals: [], userAccounts: DEFAULT_USERS };
  }
}

// Real-time cached in-memory database synchronized with Excel
let { items, inward, outward, categories, pendingApprovals, userAccounts } = loadDatabaseFromExcel();

// Verification and Secure Sessions storage
const SESSIONS: Record<string, { username: string; role: 'admin' | 'staff' }> = {};

// Helper to verify auth tokens on API calls
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token || !SESSIONS[token]) {
    return res.status(401).json({ error: "Access Denied. Please log in secure session." });
  }
  (req as any).user = SESSIONS[token];
  next();
}

// Helper to enforce admin authorization for specific endpoints
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = (req as any).user;
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden. Admin authorization is required to perform inventory changes or log inward receipts." });
  }
  next();
}

// Helper to restrict access to only the literal 'admin' username
function requireLiteralAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = (req as any).user;
  if (!user || user.username.toLowerCase() !== "admin") {
    return res.status(403).json({ error: "Forbidden. Only the user with username 'admin' is authorized to perform user account management operations." });
  }
  next();
}

// ---------------- API ENDPOINTS ----------------

// 1. Secure LOGIN
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Please enter both Username and Password" });
  }

  // Dynamic user matching from Excel-stored roster
  let role: "admin" | "staff" | null = null;
  const matchedUser = userAccounts.find(
    u => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
  );
  if (matchedUser) {
    role = matchedUser.role;
  }

  if (!role) {
    return res.status(401).json({ error: "Invalid credentials. Try admin/admin123 or staff/staff123, or ask an Admin to register your account." });
  }

  const token = `tok_${role}_${Math.random().toString(36).substring(2, 15)}`;
  const finalUsername = matchedUser ? matchedUser.username : username;
  SESSIONS[token] = { username: finalUsername, role };

  const sessionResponse: UserSession = {
    username: finalUsername,
    role,
    token
  };

  res.json(sessionResponse);
});

// 2. Secure LOGOUT
app.post("/api/auth/logout", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token && SESSIONS[token]) {
    delete SESSIONS[token];
  }
  res.json({ success: true, message: "Logged out security session successfully." });
});

// 2.5 Dynamic User Management Endpoints (Literal Admin only)
// GET list of all users
app.get("/api/users", authenticate, requireLiteralAdmin, (req, res) => {
  res.json({ success: true, userAccounts });
});

// POST register/add a new user
app.post("/api/users", authenticate, requireLiteralAdmin, (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ error: "Username, password and role are required fields." });
  }

  const cleanUsername = username.trim();
  const cleanRole = role.trim().toLowerCase();

  if (cleanRole !== "admin" && cleanRole !== "staff") {
    return res.status(400).json({ error: "Role option must be either 'admin' or 'staff'." });
  }

  // Check if username already exists
  const exists = userAccounts.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: `A user with username '${cleanUsername}' already exists.` });
  }

  const newUser: UserAccount = {
    username: cleanUsername,
    password: password.trim(),
    role: cleanRole as "admin" | "staff"
  };

  userAccounts.push(newUser);
  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals, userAccounts);

  res.status(201).json({
    success: true,
    message: `User Account for '${cleanUsername}' (${cleanRole}) created successfully in system roster.`,
    userAccounts
  });
});

// DELETE remove a user account
app.delete("/api/users/:username", authenticate, requireLiteralAdmin, (req, res) => {
  const { username } = req.params;
  const caller = (req as any).user;

  if (username.toLowerCase() === caller.username.toLowerCase()) {
    return res.status(400).json({ error: "You cannot delete your own logged-in admin account!" });
  }

  const index = userAccounts.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
  if (index === -1) {
    return res.status(404).json({ error: `User with username '${username}' not found.` });
  }

  const deletedUser = userAccounts[index];
  userAccounts.splice(index, 1);
  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals, userAccounts);

  res.json({
    success: true,
    message: `User account '${deletedUser.username}' was removed successfully from system roster.`,
    userAccounts
  });
});

// 3. GET current session
app.get("/api/auth/session", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token && SESSIONS[token]) {
    res.json({ ...SESSIONS[token], token });
  } else {
    res.status(401).json({ error: "No active secure session." });
  }
});

// 4. GET Inventory dashboard & tracking information
app.get("/api/inventory", authenticate, (req, res) => {
  const caller = (req as any).user;
  const safeUsers = caller && caller.username.toLowerCase() === "admin"
    ? userAccounts
    : userAccounts.map(u => ({ username: u.username, role: u.role }));
  res.json({ items, inward, outward, categories, pendingApprovals, userAccounts: safeUsers });
});

// 5. POST Add new Item profile / SKU definitions (Admin only)
app.post("/api/inventory/item", authenticate, requireAdmin, (req, res) => {
  const { sku, name, category, unit, minLevel, price } = req.body;

  if (!sku || !name || !category) {
    return res.status(400).json({ error: "SKU code, Item Name and Category are required." });
  }

  const existingIndex = items.findIndex(i => i.sku.toUpperCase() === sku.toUpperCase());
  if (existingIndex !== -1) {
    return res.status(400).json({ error: `SKU '${sku}' already exists in inventory database.` });
  }

  const newItem: InventoryItem = {
    sku: sku.toUpperCase().trim(),
    name: name.trim(),
    category: category.trim(),
    currentStock: 0,
    unit: unit || "pcs",
    minLevel: Number(minLevel) || 0,
    price: Number(price) || 0
  };

  // If the category entered is not yet in categories, add it automatically
  if (newItem.category && !categories.some(c => c.toLowerCase() === newItem.category.toLowerCase())) {
    categories.push(newItem.category);
  }

  items.push(newItem);
  writeDatabaseToExcel(items, inward, outward, categories);

  res.status(201).json({ message: "New inventory profile created successfully", item: newItem, items, inward, outward, categories });
});

// 5.8 POST Add new Category (Admin only)
app.post("/api/inventory/category", authenticate, requireAdmin, (req, res) => {
  const { categoryName } = req.body;

  if (!categoryName || !categoryName.trim()) {
    return res.status(400).json({ error: "Category name is required." });
  }

  const normalized = categoryName.trim();
  const alreadyExists = categories.some(c => c.toLowerCase() === normalized.toLowerCase());

  if (alreadyExists) {
    return res.status(400).json({ error: `Category '${normalized}' already exists in system database.` });
  }

  categories.push(normalized);
  writeDatabaseToExcel(items, inward, outward, categories);

  res.status(201).json({ message: "New category created successfully", categories, items, inward, outward });
});

// 5.10 DELETE Delete dynamic Inventory item (Admin only)
app.delete("/api/inventory/item/:sku", authenticate, requireAdmin, (req, res) => {
  const { sku } = req.params;

  if (!sku) {
    return res.status(400).json({ error: "SKU parameter is required." });
  }

  const index = items.findIndex(i => i.sku.toUpperCase() === sku.toUpperCase());
  if (index === -1) {
    return res.status(404).json({ error: `SKU '${sku}' was not found in database.` });
  }

  const deletedItem = items[index];
  
  // Guard: if current stock is available (> 0), don't allow deletion.
  if (deletedItem.currentStock > 0) {
    return res.status(400).json({ 
      error: `Cannot delete item '${deletedItem.name}' (SKU: ${deletedItem.sku}) because it currently has ${deletedItem.currentStock} ${deletedItem.unit || 'pcs'} in stock. Dispatch or adjust all remaining stock first.` 
    });
  }

  items.splice(index, 1);

  writeDatabaseToExcel(items, inward, outward, categories);

  res.json({ message: `SKU '${deletedItem.sku}' profile deleted successfully.`, items, inward, outward, categories });
});

// 5.9 DELETE Delete Category (Admin only)
app.delete("/api/inventory/category/:name", authenticate, requireAdmin, (req, res) => {
  const { name } = req.params;

  if (!name) {
    return res.status(400).json({ error: "Category name is required." });
  }

  const categoryToDelete = name.trim();
  const index = categories.findIndex(c => c.toLowerCase() === categoryToDelete.toLowerCase());

  if (index === -1) {
    return res.status(404).json({ error: `Category '${categoryToDelete}' not found in database.` });
  }

  // Remove category from array
  categories.splice(index, 1);

  // Update existing items in deleted category to "General"
  items.forEach(item => {
    if (item.category && item.category.toLowerCase() === categoryToDelete.toLowerCase()) {
      item.category = "General";
    }
  });

  // Ensure "General" is present in categories
  if (!categories.some(c => c.toLowerCase() === "general")) {
    categories.push("General");
  }

  writeDatabaseToExcel(items, inward, outward, categories);

  res.json({ message: `Category '${categoryToDelete}' deleted successfully`, categories, items, inward, outward });
});

// 5.5 POST Update Safe Level Limit for item (Admin only)
app.post("/api/inventory/item/safelimit", authenticate, requireAdmin, (req, res) => {
  const { sku, minLevel } = req.body;

  if (!sku) {
    return res.status(400).json({ error: "SKU parameter is required." });
  }

  const item = items.find(i => i.sku.toUpperCase() === sku.toUpperCase());
  if (!item) {
    return res.status(404).json({ error: `SKU '${sku}' was not found in database registry.` });
  }

  const newMinLevel = parseInt(minLevel);
  if (isNaN(newMinLevel) || newMinLevel < 0) {
    return res.status(400).json({ error: "Safety level threshold must be a non-negative integer value." });
  }

  item.minLevel = newMinLevel;
  writeDatabaseToExcel(items, inward, outward);

  res.json({ message: "Item safety reorder limit updated successfully", item, items, inward, outward });
});

// 6. POST inward entry process (Inward stock - Admin only)
app.post("/api/inventory/inward", authenticate, requireAdmin, (req, res) => {
  const { sku, quantity, supplier, unitPrice, date } = req.body;
  const user = (req as any).user;

  if (!sku || !quantity || !supplier) {
    return res.status(400).json({ error: "SKU, quantity, and supplier name are required specifications." });
  }

  const qty = Number(quantity);
  const priceVal = Number(unitPrice) || 0;
  if (isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: "Quantity must be a positive integer value." });
  }

  // Find target Stock Item
  const item = items.find(i => i.sku.toUpperCase() === sku.toUpperCase());
  if (!item) {
    return res.status(404).json({ error: `SKU '${sku}' was not found. Please create an item profile first.` });
  }

  // Log Inward Transaction record
  const inwardId = `IN-${1000 + inward.length + 1}`;
  const newInward: InwardRecord = {
    id: inwardId,
    date: date || new Date().toISOString().split("T")[0],
    sku: item.sku,
    name: item.name,
    quantity: qty,
    supplier: supplier.trim(),
    unitPrice: priceVal > 0 ? priceVal : item.price,
    totalValue: qty * (priceVal > 0 ? priceVal : item.price),
    loggedBy: user.username
  };

  // Execute actual database changes
  item.currentStock += qty;
  // Dynamic update of cost asset price with moving weight averaged price or just update latest
  if (priceVal > 0) {
    item.price = parseFloat(((item.price * (item.currentStock - qty) + priceVal * qty) / item.currentStock).toFixed(2)) || priceVal;
  }

  inward.unshift(newInward); // Prepends to keep latest first in lists
  writeDatabaseToExcel(items, inward, outward);

  res.json({ message: "Stock inward log completed and synced to Excel.", items, inward, outward });
});

// 7. POST outward entry process (Outward stock)
app.post("/api/inventory/outward", authenticate, (req, res) => {
  const { sku, quantity, customer, unitPrice, purpose, date } = req.body;
  const user = (req as any).user;

  if (!sku || !quantity || !customer) {
    return res.status(400).json({ error: "SKU, dispatch quantity, and customer name are required specifications." });
  }

  const qty = Number(quantity);
  const priceVal = Number(unitPrice) || 0;
  if (isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: "Dispatch quantity must be a positive integer greater than zero." });
  }

  // Find target Stock Item
  const item = items.find(i => i.sku.toUpperCase() === sku.toUpperCase());
  if (!item) {
    return res.status(404).json({ error: `Sku '${sku}' does not exist in inventory records.` });
  }

  // Ensure sufficient inventory exists for dispatching
  if (item.currentStock < qty) {
    return res.status(400).json({
      error: `Insufficient Stock! Current stock level for '${item.name}' is only ${item.currentStock} ${item.unit}. You requested dispatch of ${qty} ${item.unit}.`
    });
  }

  // Create Outward Transaction details
  const sellingPrice = priceVal > 0 ? priceVal : (item.price * 1.2); // Fallback to 20% markup if not specified
  const roundedPrice = parseFloat(sellingPrice.toFixed(2));
  const roundedTotal = parseFloat((qty * sellingPrice).toFixed(2));

  // If STAFF log in, always ask approval of admin before outward delivery
  if (user.role === "staff") {
    const approvalId = `REQ-${1000 + pendingApprovals.length + 1}`;
    const newPending: PendingApproval = {
      id: approvalId,
      date: date || new Date().toISOString().split("T")[0],
      type: "single",
      customer: customer.trim(),
      loggedBy: user.username,
      status: "pending",
      items: [{
        sku: item.sku,
        name: item.name,
        quantity: qty,
        unitPrice: roundedPrice,
        purpose: purpose?.trim() || "Regular Shipment",
        unit: item.unit
      }],
      totalValue: roundedTotal
    };

    pendingApprovals.unshift(newPending);
    writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);

    return res.json({
      message: `Staff delivery request '${approvalId}' submitted. Pending admin approval before dispatch.`,
      isPendingApproval: true,
      pendingApprovalId: approvalId,
      items,
      inward,
      outward,
      pendingApprovals,
      categories
    });
  }

  // Otherwise, if ADMIN, process immediately
  const outwardId = `OUT-${1000 + outward.length + 1}`;
  const newOutward: OutwardRecord = {
    id: outwardId,
    date: date || new Date().toISOString().split("T")[0],
    sku: item.sku,
    name: item.name,
    quantity: qty,
    customer: customer.trim(),
    unitPrice: roundedPrice,
    totalValue: roundedTotal,
    loggedBy: user.username,
    purpose: purpose?.trim() || "Regular Shipment"
  };

  item.currentStock -= qty;
  outward.unshift(newOutward); // Show latest outward dispatch log at top
  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);

  res.json({ message: "Stock outward log completed & dispatched in real-time.", items, inward, outward, pendingApprovals });
});

// 7.1 POST Bulk Outward Dispatches (Combined Cart Approval)
app.post("/api/inventory/outward/bulk", authenticate, (req, res) => {
  const { customer, date, dispatchItems } = req.body;
  const user = (req as any).user;

  if (!customer) {
    return res.status(400).json({ error: "Customer name is required for combined outward dispatches." });
  }

  if (!dispatchItems || !Array.isArray(dispatchItems) || dispatchItems.length === 0) {
    return res.status(400).json({ error: "Cart is empty. Please add items to dispatch." });
  }

  // Pre-validate atomically
  const validatedItems: Array<{
    item: any;
    qty: number;
    sellingPrice: number;
    purpose: string;
  }> = [];

  let overallTotal = 0;

  for (const entry of dispatchItems) {
    const { sku, quantity, unitPrice, purpose } = entry;
    if (!sku || quantity === undefined) {
      return res.status(400).json({ error: "Each entry must specify an SKU and a dispatch quantity." });
    }

    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: `Quantity for SKU '${sku}' must be a positive number greater than 0.` });
    }

    const dbItem = items.find(i => i.sku.toUpperCase() === sku.toUpperCase());
    if (!dbItem) {
      return res.status(404).json({ error: `Inventory item with SKU '${sku}' was not found.` });
    }

    if (dbItem.currentStock < qty) {
      return res.status(400).json({
        error: `Insufficient Stock for '${dbItem.name}' (SKU: ${sku})! Current level is ${dbItem.currentStock} ${dbItem.unit}, while outward request is ${qty} ${dbItem.unit}.`
      });
    }

    const priceVal = Number(unitPrice) || 0;
    const sellingPrice = priceVal > 0 ? priceVal : (dbItem.price * 1.2);
    const roundedPrice = parseFloat(sellingPrice.toFixed(2));
    overallTotal += parseFloat((qty * roundedPrice).toFixed(2));

    validatedItems.push({
      item: dbItem,
      qty,
      sellingPrice: roundedPrice,
      purpose: purpose?.trim() || "Combined Shipment"
    });
  }

  const currentDateStr = date || new Date().toISOString().split("T")[0];

  // If STAFF log in, always ask approval of admin before outward delivery
  if (user.role === "staff") {
    const approvalId = `REQ-${1000 + pendingApprovals.length + 1}`;
    const newPending: PendingApproval = {
      id: approvalId,
      date: currentDateStr,
      type: "bulk",
      customer: customer.trim(),
      loggedBy: user.username,
      status: "pending",
      items: validatedItems.map(vi => ({
        sku: vi.item.sku,
        name: vi.item.name,
        quantity: vi.qty,
        unitPrice: vi.sellingPrice,
        purpose: vi.purpose,
        unit: vi.item.unit
      })),
      totalValue: parseFloat(overallTotal.toFixed(2))
    };

    pendingApprovals.unshift(newPending);
    writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);

    return res.json({
      message: `Combined staff delivery request '${approvalId}' submitted. Pending admin approval before dispatch.`,
      isPendingApproval: true,
      pendingApprovalId: approvalId,
      items,
      inward,
      outward,
      pendingApprovals,
      categories
    });
  }

  // All checked and sound - apply updates immediately if ADMIN
  const createdRecords: OutwardRecord[] = [];

  for (let i = 0; i < validatedItems.length; i++) {
    const { item, qty, sellingPrice, purpose } = validatedItems[i];
    const outwardId = `OUT-${1000 + outward.length + 1 + i}`;
    
    const newRecord: OutwardRecord = {
      id: outwardId,
      date: currentDateStr,
      sku: item.sku,
      name: item.name,
      quantity: qty,
      customer: customer.trim(),
      unitPrice: sellingPrice,
      totalValue: parseFloat((qty * sellingPrice).toFixed(2)),
      loggedBy: user.username,
      purpose
    };

    item.currentStock -= qty;
    createdRecords.push(newRecord);
  }

  // Prepend to database
  createdRecords.forEach(rec => {
    outward.unshift(rec);
  });

  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);

  res.json({
    message: `Successfully approved and dispatched combined shipment of ${createdRecords.length} items.`,
    items,
    inward,
    outward,
    categories,
    pendingApprovals
  });
});

// 7.2 POST Approve Pending Outward Request (Admin only)
app.post("/api/inventory/approvals/:id/approve", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const user = (req as any).user;

  const request = pendingApprovals.find(p => p.id === id);
  if (!request) {
    return res.status(404).json({ error: `Approval request '${id}' not found.` });
  }

  if (request.status !== "pending") {
    return res.status(400).json({ error: `Approval request '${id}' is already '${request.status}'.` });
  }

  // Pre-validate stock levels for all items in request
  for (const entry of request.items) {
    const dbItem = items.find(i => i.sku.toUpperCase() === entry.sku.toUpperCase());
    if (!dbItem) {
      return res.status(404).json({ error: `Inventory item with SKU '${entry.sku}' was deleted or does not exist.` });
    }
    if (dbItem.currentStock < entry.quantity) {
      return res.status(400).json({
        error: `Insufficient Stock for '${dbItem.name}' (SKU: ${entry.sku})! Current level is ${dbItem.currentStock} ${dbItem.unit}, while approval request demands ${entry.quantity} ${dbItem.unit}.`
      });
    }
  }

  // Apply actual changes to inventory and create Outward Records
  const currentDateStr = new Date().toISOString().split("T")[0];
  const createdRecords: OutwardRecord[] = [];

  for (let i = 0; i < request.items.length; i++) {
    const entry = request.items[i];
    const dbItem = items.find(i => i.sku.toUpperCase() === entry.sku.toUpperCase())!;
    const outwardId = `OUT-${1000 + outward.length + 1 + i}`;

    const newRecord: OutwardRecord = {
      id: outwardId,
      date: currentDateStr,
      sku: dbItem.sku,
      name: dbItem.name,
      quantity: entry.quantity,
      customer: request.customer,
      unitPrice: entry.unitPrice,
      totalValue: parseFloat((entry.quantity * entry.unitPrice).toFixed(2)),
      loggedBy: `${request.loggedBy} (Approved by admin: ${user.username})`,
      purpose: entry.purpose || "Staff Request Approved"
    };

    dbItem.currentStock -= entry.quantity;
    createdRecords.push(newRecord);
  }

  // Prepend new records to outward history list
  createdRecords.forEach(rec => {
    outward.unshift(rec);
  });

  // Set Request Status to Approved
  request.status = "approved";

  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);

  res.json({
    message: `Request '${id}' approved and logged as dispatched successfully.`,
    items,
    inward,
    outward,
    pendingApprovals,
    categories
  });
});

// 7.3 POST Reject Pending Outward Request (Admin only)
app.post("/api/inventory/approvals/:id/reject", authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const request = pendingApprovals.find(p => p.id === id);
  if (!request) {
    return res.status(404).json({ error: `Approval request '${id}' not found.` });
  }

  if (request.status !== "pending") {
    return res.status(400).json({ error: `Approval request '${id}' is already '${request.status}'.` });
  }

  request.status = "rejected";

  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);

  res.json({
    message: `Request '${id}' has been rejected.`,
    items,
    inward,
    outward,
    pendingApprovals,
    categories
  });
});

// 8. GET Download current server inventory.xlsx file
app.get("/api/inventory/download", authenticate, (req, res) => {
  // Always regenerate file dynamically before sending so it contains the freshest database records
  writeDatabaseToExcel(items, inward, outward, categories, pendingApprovals);
  if (!fs.existsSync(EXCEL_PATH)) {
    return res.status(404).json({ error: "Master spreadsheet could not be loaded." });
  }
  res.download(EXCEL_PATH, "Stock_Inventory_Master.xlsx");
});

// 9. POST Upload dynamic excel file to sync and overwrite system database (Admin only)
app.post("/api/inventory/upload", authenticate, requireAdmin, (req, res) => {
  const { fileBase64 } = req.body;

  if (!fileBase64) {
    return res.status(400).json({ error: "Missing uploaded Excel workbook payload elements." });
  }

  try {
    const rawBuffer = Buffer.from(fileBase64.split(";base64,").pop() || fileBase64, "base64");
    
    // Save to Disk safely to act as the cloud master Excel
    fs.writeFileSync(EXCEL_PATH, rawBuffer);

    // Read it right back to refresh current server internal state memory
    const syncRes = loadDatabaseFromExcel();
    items = syncRes.items;
    inward = syncRes.inward;
    outward = syncRes.outward;
    categories = syncRes.categories;
    pendingApprovals = syncRes.pendingApprovals;
    userAccounts = syncRes.userAccounts;

    res.json({
      success: true,
      message: "Database fully updated and cloud-synced with uploaded Excel Workbook!",
      items,
      inward,
      outward,
      categories,
      pendingApprovals,
      userAccounts
    });
  } catch (error: any) {
    console.error("Error handling Excel spreadsheet upload sync:", error);
    res.status(500).json({ error: "Failed parsing Excel sheet. Please make sure sheet formats match standard headers." });
  }
});


// ---------------- EXPRESS VITE INTERFACES ----------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server executing live on: http://localhost:${PORT}`);
  });
}

startServer();
