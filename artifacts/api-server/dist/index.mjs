import { createRequire as __bannerCrReq } from 'node:module';
import __bannerPath from 'node:path';
import __bannerUrl from 'node:url';
const require = __bannerCrReq(import.meta.url);
const __filename = __bannerUrl.fileURLToPath(import.meta.url);
const __dirname = __bannerPath.dirname(__filename);
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/index.ts
import express from "express";
import session from "express-session";
import cors from "cors";
import pinoHttp from "pino-http";

// src/logger.ts
import pino from "pino";
var logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  transport: process.env.NODE_ENV !== "production" ? { target: "pino-pretty", options: { colorize: true } } : void 0
});

// src/routes/auth.ts
import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq, and } from "drizzle-orm";

// src/db.ts
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

// ../../lib/db/src/index.ts
var src_exports = {};
__export(src_exports, {
  itemTypeEnum: () => itemTypeEnum,
  mpesaPendingPayments: () => mpesaPendingPayments,
  paymentMethodEnum: () => paymentMethodEnum,
  products: () => products,
  services: () => services,
  transactionItems: () => transactionItems,
  transactionStatusEnum: () => transactionStatusEnum,
  transactions: () => transactions,
  userRoleEnum: () => userRoleEnum,
  users: () => users
});

// ../../lib/db/src/schema.ts
import {
  pgTable,
  serial,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  pgEnum,
  text
} from "drizzle-orm/pg-core";
var userRoleEnum = pgEnum("user_role", ["admin", "attendant"]);
var paymentMethodEnum = pgEnum("payment_method", ["cash", "mpesa"]);
var transactionStatusEnum = pgEnum("transaction_status", [
  "pending",
  "completed",
  "failed"
]);
var itemTypeEnum = pgEnum("item_type", ["product", "service"]);
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  pinHash: varchar("pin_hash", { length: 255 }).notNull(),
  role: userRoleEnum("role").notNull().default("attendant"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow()
});
var products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  buyingPrice: numeric("buying_price", { precision: 10, scale: 2 }).notNull(),
  sellingPrice: numeric("selling_price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow()
});
var services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  pricePerUnit: numeric("price_per_unit", { precision: 10, scale: 2 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  icon: varchar("icon", { length: 50 }).notNull().default("Monitor"),
  isActive: boolean("is_active").notNull().default(true)
});
var transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  reference: varchar("reference", { length: 50 }).notNull().unique(),
  attendantId: integer("attendant_id").notNull().references(() => users.id),
  attendantName: varchar("attendant_name", { length: 100 }).notNull(),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  mpesaRef: varchar("mpesa_ref", { length: 100 }),
  mpesaPhone: varchar("mpesa_phone", { length: 20 }),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  profit: numeric("profit", { precision: 10, scale: 2 }).notNull(),
  status: transactionStatusEnum("status").notNull().default("completed"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});
var transactionItems = pgTable("transaction_items", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id").notNull().references(() => transactions.id),
  itemType: itemTypeEnum("item_type").notNull(),
  itemId: integer("item_id").notNull(),
  itemName: varchar("item_name", { length: 200 }).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  buyingPrice: numeric("buying_price", { precision: 10, scale: 2 }),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull()
});
var mpesaPendingPayments = pgTable("mpesa_pending_payments", {
  id: serial("id").primaryKey(),
  checkoutRequestId: varchar("checkout_request_id", { length: 100 }).notNull().unique(),
  merchantRequestId: varchar("merchant_request_id", { length: 100 }).notNull(),
  attendantId: integer("attendant_id").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }),
  profit: numeric("profit", { precision: 10, scale: 2 }),
  transactionItems: text("transaction_items").notNull(),
  status: transactionStatusEnum("status").notNull().default("pending"),
  mpesaRef: varchar("mpesa_ref", { length: 100 }),
  transactionId: integer("transaction_id"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// src/db.ts
var { Pool } = pg;
var pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false
});
var db = drizzle(pool, { schema: src_exports });

// src/middleware/auth.ts
var requireAuth = (req, res, next) => {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
};
var requireAdmin = (req, res, next) => {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (req.session.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
};

// src/routes/auth.ts
var router = Router();
router.get("/users", async (req, res) => {
  const users2 = await db.select({ id: src_exports.users.id, name: src_exports.users.name, role: src_exports.users.role, isActive: src_exports.users.isActive }).from(src_exports.users).where(eq(src_exports.users.isActive, true));
  res.json(users2);
});
router.post("/login", async (req, res) => {
  const { userId, pin } = req.body;
  if (!userId || !pin) {
    res.status(400).json({ error: "userId and pin are required" });
    return;
  }
  const [user] = await db.select().from(src_exports.users).where(and(eq(src_exports.users.id, userId), eq(src_exports.users.isActive, true)));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(pin, user.pinHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  req.session.userId = user.id;
  req.session.role = user.role;
  req.session.name = user.name;
  res.json({
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString()
    }
  });
});
router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});
router.get("/me", requireAuth, async (req, res) => {
  const [user] = await db.select().from(src_exports.users).where(eq(src_exports.users.id, req.session.userId));
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({
    id: user.id,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString()
  });
});
var auth_default = router;

// src/routes/products.ts
import { Router as Router2 } from "express";
import { eq as eq2, and as and2 } from "drizzle-orm";
var router2 = Router2();
router2.get("/", requireAuth, async (req, res) => {
  const { search, category } = req.query;
  let conditions = [eq2(src_exports.products.isActive, true)];
  if (category) {
    conditions.push(eq2(src_exports.products.category, category));
  }
  let products2 = await db.select().from(src_exports.products).where(and2(...conditions));
  if (search) {
    const s = search.toLowerCase();
    products2 = products2.filter(
      (p) => p.name.toLowerCase().includes(s) || p.category.toLowerCase().includes(s)
    );
  }
  res.json(
    products2.map((p) => ({
      ...p,
      buyingPrice: Number(p.buyingPrice),
      sellingPrice: Number(p.sellingPrice),
      createdAt: p.createdAt?.toISOString()
    }))
  );
});
router2.post("/", requireAdmin, async (req, res) => {
  const { name, category, buyingPrice, sellingPrice, quantity, lowStockThreshold } = req.body;
  const [product] = await db.insert(src_exports.products).values({
    name,
    category,
    buyingPrice: String(buyingPrice),
    sellingPrice: String(sellingPrice),
    quantity,
    lowStockThreshold: lowStockThreshold ?? 5
  }).returning();
  res.status(201).json({
    ...product,
    buyingPrice: Number(product.buyingPrice),
    sellingPrice: Number(product.sellingPrice),
    createdAt: product.createdAt?.toISOString()
  });
});
router2.patch("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const updates = req.body;
  const patch = {};
  if (updates.name !== void 0) patch.name = updates.name;
  if (updates.category !== void 0) patch.category = updates.category;
  if (updates.buyingPrice !== void 0) patch.buyingPrice = String(updates.buyingPrice);
  if (updates.sellingPrice !== void 0) patch.sellingPrice = String(updates.sellingPrice);
  if (updates.quantity !== void 0) patch.quantity = updates.quantity;
  if (updates.lowStockThreshold !== void 0) patch.lowStockThreshold = updates.lowStockThreshold;
  if (updates.isActive !== void 0) patch.isActive = updates.isActive;
  const [product] = await db.update(src_exports.products).set(patch).where(eq2(src_exports.products.id, id)).returning();
  if (!product) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    ...product,
    buyingPrice: Number(product.buyingPrice),
    sellingPrice: Number(product.sellingPrice),
    createdAt: product.createdAt?.toISOString()
  });
});
var products_default = router2;

// src/routes/services.ts
import { Router as Router3 } from "express";
import { eq as eq3 } from "drizzle-orm";
var router3 = Router3();
router3.get("/", requireAuth, async (req, res) => {
  const services2 = await db.select().from(src_exports.services).where(eq3(src_exports.services.isActive, true));
  res.json(
    services2.map((s) => ({
      ...s,
      pricePerUnit: Number(s.pricePerUnit)
    }))
  );
});
router3.post("/", requireAdmin, async (req, res) => {
  const { name, category, pricePerUnit, unit, icon } = req.body;
  const [service] = await db.insert(src_exports.services).values({
    name,
    category,
    pricePerUnit: String(pricePerUnit),
    unit,
    icon: icon ?? "Monitor"
  }).returning();
  res.status(201).json({ ...service, pricePerUnit: Number(service.pricePerUnit) });
});
router3.patch("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { name, category, pricePerUnit, unit, icon } = req.body;
  const patch = {};
  if (name !== void 0) patch.name = name;
  if (category !== void 0) patch.category = category;
  if (pricePerUnit !== void 0) patch.pricePerUnit = String(pricePerUnit);
  if (unit !== void 0) patch.unit = unit;
  if (icon !== void 0) patch.icon = icon;
  const [service] = await db.update(src_exports.services).set(patch).where(eq3(src_exports.services.id, id)).returning();
  if (!service) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ ...service, pricePerUnit: Number(service.pricePerUnit) });
});
var services_default = router3;

// src/routes/transactions.ts
import { Router as Router4 } from "express";
import { eq as eq4, sql, desc } from "drizzle-orm";
var router4 = Router4();
function formatTransaction(tx, items) {
  return {
    id: tx.id,
    reference: tx.reference,
    attendantId: tx.attendantId,
    attendantName: tx.attendantName,
    paymentMethod: tx.paymentMethod,
    mpesaRef: tx.mpesaRef,
    mpesaPhone: tx.mpesaPhone,
    subtotal: Number(tx.subtotal),
    total: Number(tx.total),
    profit: Number(tx.profit),
    status: tx.status,
    notes: tx.notes,
    createdAt: tx.createdAt.toISOString(),
    items: items.map((item) => ({
      id: item.id,
      itemType: item.itemType,
      itemId: item.itemId,
      itemName: item.itemName,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      buyingPrice: item.buyingPrice ? Number(item.buyingPrice) : null,
      subtotal: Number(item.subtotal)
    }))
  };
}
router4.get("/", requireAuth, async (req, res) => {
  const { date, month, limit } = req.query;
  let txs = await db.select().from(src_exports.transactions).orderBy(desc(src_exports.transactions.createdAt)).limit(limit ? Number(limit) : 500);
  if (date) {
    const d = new Date(date);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    txs = txs.filter((t) => t.createdAt >= d && t.createdAt < next);
  } else if (month) {
    const [year, mon] = month.split("-").map(Number);
    const start = new Date(year, mon - 1, 1);
    const end = new Date(year, mon, 1);
    txs = txs.filter((t) => t.createdAt >= start && t.createdAt < end);
  }
  const result = await Promise.all(
    txs.map(async (tx) => {
      const items = await db.select().from(src_exports.transactionItems).where(eq4(src_exports.transactionItems.transactionId, tx.id));
      return formatTransaction(tx, items);
    })
  );
  res.json(result);
});
router4.post("/", requireAuth, async (req, res) => {
  const body = req.body;
  const reference = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const [user] = await db.select({ name: src_exports.users.name }).from(src_exports.users).where(eq4(src_exports.users.id, body.attendantId));
  const [tx] = await db.insert(src_exports.transactions).values({
    reference,
    attendantId: body.attendantId,
    attendantName: user?.name ?? "Unknown",
    paymentMethod: body.paymentMethod,
    mpesaRef: body.mpesaRef ?? null,
    mpesaPhone: body.mpesaPhone ?? null,
    subtotal: String(body.subtotal),
    total: String(body.total),
    profit: String(body.profit),
    status: "completed",
    notes: body.notes ?? null
  }).returning();
  const items = await db.insert(src_exports.transactionItems).values(
    body.items.map((item) => ({
      transactionId: tx.id,
      itemType: item.itemType,
      itemId: item.itemId,
      itemName: item.itemName,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
      subtotal: String(item.subtotal)
    }))
  ).returning();
  for (const item of body.items) {
    if (item.itemType === "product") {
      await db.update(src_exports.products).set({ quantity: sql`${src_exports.products.quantity} - ${item.quantity}` }).where(eq4(src_exports.products.id, item.itemId));
    }
  }
  res.status(201).json(formatTransaction(tx, items));
});
var transactions_default = router4;

// src/routes/dashboard.ts
import { Router as Router5 } from "express";
import { eq as eq5, and as and4, sql as sql2 } from "drizzle-orm";
var router5 = Router5();
router5.get("/", requireAuth, async (req, res) => {
  const now = /* @__PURE__ */ new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const allTxs = await db.select().from(src_exports.transactions).where(eq5(src_exports.transactions.status, "completed"));
  const todayTxs = allTxs.filter((t) => t.createdAt >= todayStart && t.createdAt < todayEnd);
  const monthTxs = allTxs.filter((t) => t.createdAt >= monthStart && t.createdAt < monthEnd);
  const todayRevenue = todayTxs.reduce((s, t) => s + Number(t.total), 0);
  const todayProfit = todayTxs.reduce((s, t) => s + Number(t.profit), 0);
  const monthlyRevenue = monthTxs.reduce((s, t) => s + Number(t.total), 0);
  const todayCash = todayTxs.filter((t) => t.paymentMethod === "cash");
  const todayMpesa = todayTxs.filter((t) => t.paymentMethod === "mpesa");
  const cashRevenue = todayCash.reduce((s, t) => s + Number(t.total), 0);
  const mpesaRevenue = todayMpesa.reduce((s, t) => s + Number(t.total), 0);
  const lowStockCount = await db.select().from(src_exports.products).where(
    and4(
      eq5(src_exports.products.isActive, true),
      sql2`${src_exports.products.quantity} <= ${src_exports.products.lowStockThreshold}`
    )
  );
  const recent = allTxs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10);
  const recentWithItems = await Promise.all(
    recent.map(async (tx) => {
      const items = await db.select().from(src_exports.transactionItems).where(eq5(src_exports.transactionItems.transactionId, tx.id));
      return {
        id: tx.id,
        reference: tx.reference,
        attendantId: tx.attendantId,
        attendantName: tx.attendantName,
        paymentMethod: tx.paymentMethod,
        mpesaRef: tx.mpesaRef,
        mpesaPhone: tx.mpesaPhone,
        subtotal: Number(tx.subtotal),
        total: Number(tx.total),
        profit: Number(tx.profit),
        status: tx.status,
        notes: tx.notes,
        createdAt: tx.createdAt.toISOString(),
        items: items.map((i) => ({
          id: i.id,
          itemType: i.itemType,
          itemId: i.itemId,
          itemName: i.itemName,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          buyingPrice: i.buyingPrice ? Number(i.buyingPrice) : null,
          subtotal: Number(i.subtotal)
        }))
      };
    })
  );
  res.json({
    todayRevenue,
    todayProfit,
    monthlyRevenue,
    lowStockCount: lowStockCount.length,
    cashRevenue,
    mpesaRevenue,
    cashCount: todayCash.length,
    mpesaCount: todayMpesa.length,
    recentTransactions: recentWithItems
  });
});
var dashboard_default = router5;

// src/routes/reports.ts
import { Router as Router6 } from "express";
import { eq as eq6 } from "drizzle-orm";
var router6 = Router6();
router6.get("/", requireAdmin, async (req, res) => {
  const { date, month } = req.query;
  let allTxs = await db.select().from(src_exports.transactions).where(eq6(src_exports.transactions.status, "completed"));
  if (date) {
    const d = new Date(date);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    allTxs = allTxs.filter((t) => t.createdAt >= d && t.createdAt < next);
  } else if (month) {
    const [year, mon] = month.split("-").map(Number);
    const start = new Date(year, mon - 1, 1);
    const end = new Date(year, mon, 1);
    allTxs = allTxs.filter((t) => t.createdAt >= start && t.createdAt < end);
  }
  const revenue = allTxs.reduce((s, t) => s + Number(t.total), 0);
  const profit = allTxs.reduce((s, t) => s + Number(t.profit), 0);
  const mpesaCount = allTxs.filter((t) => t.paymentMethod === "mpesa").length;
  const cashCount = allTxs.filter((t) => t.paymentMethod === "cash").length;
  const txsWithItems = await Promise.all(
    allTxs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map(async (tx) => {
      const items = await db.select().from(src_exports.transactionItems).where(eq6(src_exports.transactionItems.transactionId, tx.id));
      return {
        id: tx.id,
        reference: tx.reference,
        attendantId: tx.attendantId,
        attendantName: tx.attendantName,
        paymentMethod: tx.paymentMethod,
        mpesaRef: tx.mpesaRef,
        mpesaPhone: tx.mpesaPhone,
        subtotal: Number(tx.subtotal),
        total: Number(tx.total),
        profit: Number(tx.profit),
        status: tx.status,
        notes: tx.notes,
        createdAt: tx.createdAt.toISOString(),
        items: items.map((i) => ({
          id: i.id,
          itemType: i.itemType,
          itemId: i.itemId,
          itemName: i.itemName,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          buyingPrice: i.buyingPrice ? Number(i.buyingPrice) : null,
          subtotal: Number(i.subtotal)
        }))
      };
    })
  );
  res.json({ revenue, profit, mpesaCount, cashCount, transactions: txsWithItems });
});
var reports_default = router6;

// src/routes/staff.ts
import { Router as Router7 } from "express";
import { eq as eq7 } from "drizzle-orm";
import bcrypt2 from "bcryptjs";
var router7 = Router7();
router7.get("/", requireAdmin, async (req, res) => {
  const staff = await db.select().from(src_exports.users);
  res.json(
    staff.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString()
    }))
  );
});
router7.post("/", requireAdmin, async (req, res) => {
  const { name, pin } = req.body;
  const pinHash = await bcrypt2.hash(pin, 10);
  const [user] = await db.insert(src_exports.users).values({ name, pinHash, role: "attendant" }).returning();
  res.status(201).json({
    id: user.id,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString()
  });
});
router7.patch("/:id/pin", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { pin } = req.body;
  const pinHash = await bcrypt2.hash(pin, 10);
  await db.update(src_exports.users).set({ pinHash }).where(eq7(src_exports.users.id, id));
  res.json({ ok: true });
});
router7.delete("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await db.update(src_exports.users).set({ isActive: false }).where(eq7(src_exports.users.id, id));
  res.json({ ok: true });
});
var staff_default = router7;

// src/routes/mpesa.ts
import { Router as Router8 } from "express";
import { eq as eq8 } from "drizzle-orm";
var router8 = Router8();
var MOCK_MODE = !process.env.MPESA_CONSUMER_KEY || !process.env.MPESA_CONSUMER_SECRET;
async function getMpesaToken() {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;
  const credentials = Buffer.from(`${key}:${secret}`).toString("base64");
  const resp = await fetch(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    { headers: { Authorization: `Basic ${credentials}` } }
  );
  const data = await resp.json();
  return data.access_token;
}
router8.post("/initiate", requireAuth, async (req, res) => {
  const { phone, amount, attendantId, transactionItems: transactionItems2, subtotal, profit } = req.body;
  if (MOCK_MODE) {
    const checkoutRequestId = `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const merchantRequestId = `mock-merchant-${Date.now()}`;
    const reference = `MPE-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const [user] = await db.select({ name: src_exports.users.name }).from(src_exports.users).where(eq8(src_exports.users.id, attendantId));
    const totalAmount = amount;
    const totalProfit = profit ?? 0;
    const totalSubtotal = subtotal ?? amount;
    await db.insert(src_exports.mpesaPendingPayments).values({
      checkoutRequestId,
      merchantRequestId,
      attendantId,
      phone,
      amount: String(totalAmount),
      subtotal: String(totalSubtotal),
      profit: String(totalProfit),
      attendantName: user?.name ?? "Unknown",
      items: JSON.stringify(transactionItems2),
      status: "pending",
      reference
    });
    setTimeout(async () => {
      try {
        const [payment] = await db.select().from(src_exports.mpesaPendingPayments).where(eq8(src_exports.mpesaPendingPayments.checkoutRequestId, checkoutRequestId));
        if (!payment || payment.status !== "pending") return;
        const items = JSON.parse(payment.items);
        const [tx] = await db.insert(src_exports.transactions).values({
          reference: payment.reference,
          attendantId: payment.attendantId,
          attendantName: payment.attendantName,
          paymentMethod: "mpesa",
          mpesaRef: `MOCK${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          mpesaPhone: payment.phone,
          subtotal: payment.subtotal,
          total: payment.amount,
          profit: payment.profit,
          status: "completed"
        }).returning();
        await db.insert(src_exports.transactionItems).values(
          items.map((item) => ({
            transactionId: tx.id,
            itemType: item.itemType,
            itemId: item.itemId,
            itemName: item.itemName,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
            subtotal: String(item.subtotal)
          }))
        );
        await db.update(src_exports.mpesaPendingPayments).set({ status: "completed", transactionId: tx.id, mpesaRef: tx.mpesaRef }).where(eq8(src_exports.mpesaPendingPayments.checkoutRequestId, checkoutRequestId));
        for (const item of items) {
          if (item.itemType === "product") {
            const { sql: sql3 } = await import("drizzle-orm");
            await db.update(src_exports.products).set({ quantity: sql3`${src_exports.products.quantity} - ${item.quantity}` }).where(eq8(src_exports.products.id, item.itemId));
          }
        }
        logger.info({ checkoutRequestId }, "Mock M-Pesa payment auto-completed");
      } catch (err) {
        logger.error({ err, checkoutRequestId }, "Mock M-Pesa completion failed");
      }
    }, 5e3);
    res.json({
      checkoutRequestId,
      merchantRequestId,
      responseCode: "0",
      customerMessage: "Success. Request accepted for processing (MOCK MODE)"
    });
    return;
  }
  try {
    const token = await getMpesaToken();
    const shortcode = process.env.MPESA_SHORTCODE ?? "174379";
    const passkey = process.env.MPESA_PASSKEY ?? "";
    const timestamp2 = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp2}`).toString("base64");
    const callbackUrl = process.env.MPESA_CALLBACK_URL ?? "https://example.com/callback";
    const cleanPhone = phone.replace(/^0/, "254").replace(/^\+/, "");
    const resp = await fetch("https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp2,
        TransactionType: "CustomerPayBillOnline",
        Amount: Math.ceil(amount),
        PartyA: cleanPhone,
        PartyB: shortcode,
        PhoneNumber: cleanPhone,
        CallBackURL: callbackUrl,
        AccountReference: "MamicarPOS",
        TransactionDesc: "Payment"
      })
    });
    const data = await resp.json();
    res.json({
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      responseCode: data.ResponseCode,
      customerMessage: data.CustomerMessage
    });
  } catch (err) {
    logger.error({ err }, "M-Pesa initiate error");
    res.status(500).json({ error: "M-Pesa request failed" });
  }
});
router8.get("/status/:checkoutRequestId", requireAuth, async (req, res) => {
  const { checkoutRequestId } = req.params;
  const [payment] = await db.select().from(src_exports.mpesaPendingPayments).where(eq8(src_exports.mpesaPendingPayments.checkoutRequestId, checkoutRequestId));
  if (!payment) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    status: payment.status,
    mpesaRef: payment.mpesaRef,
    transactionId: payment.transactionId
  });
});
var mpesa_default = router8;

// src/index.ts
var app = express();
var PORT = process.env.PORT ?? "8080";
app.use(pinoHttp({ logger }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET ?? "dev-secret-change-in-prod",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1e3,
      sameSite: "lax"
    }
  })
);
app.get("/api/healthz", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/auth", auth_default);
app.use("/api/products", products_default);
app.use("/api/services", services_default);
app.use("/api/transactions", transactions_default);
app.use("/api/dashboard", dashboard_default);
app.use("/api/reports", reports_default);
app.use("/api/staff", staff_default);
app.use("/api/mpesa", mpesa_default);
app.listen(PORT, () => {
  logger.info({ port: PORT }, "API server started");
});
var index_default = app;
export {
  index_default as default
};
