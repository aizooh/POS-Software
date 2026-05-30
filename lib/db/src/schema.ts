import {
  pgTable,
  serial,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  pgEnum,
  text,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["admin", "attendant"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "mpesa"]);
export const transactionStatusEnum = pgEnum("transaction_status", [
  "pending",
  "completed",
  "failed",
]);
export const itemTypeEnum = pgEnum("item_type", ["product", "service"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  pinHash: varchar("pin_hash", { length: 255 }).notNull(),
  role: userRoleEnum("role").notNull().default("attendant"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  buyingPrice: numeric("buying_price", { precision: 10, scale: 2 }).notNull(),
  sellingPrice: numeric("selling_price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  pricePerUnit: numeric("price_per_unit", { precision: 10, scale: 2 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  icon: varchar("icon", { length: 50 }).notNull().default("Monitor"),
  isActive: boolean("is_active").notNull().default(true),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  reference: varchar("reference", { length: 50 }).notNull().unique(),
  attendantId: integer("attendant_id")
    .notNull()
    .references(() => users.id),
  attendantName: varchar("attendant_name", { length: 100 }).notNull(),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  mpesaRef: varchar("mpesa_ref", { length: 100 }),
  mpesaPhone: varchar("mpesa_phone", { length: 20 }),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  profit: numeric("profit", { precision: 10, scale: 2 }).notNull(),
  status: transactionStatusEnum("status").notNull().default("completed"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const transactionItems = pgTable("transaction_items", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id")
    .notNull()
    .references(() => transactions.id),
  itemType: itemTypeEnum("item_type").notNull(),
  itemId: integer("item_id").notNull(),
  itemName: varchar("item_name", { length: 200 }).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  buyingPrice: numeric("buying_price", { precision: 10, scale: 2 }),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
});

export const mpesaPendingPayments = pgTable("mpesa_pending_payments", {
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
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
