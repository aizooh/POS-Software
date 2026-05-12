import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const transactionsTable = pgTable("transactions", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  attendantId: integer("attendant_id").notNull(),
  paymentMethod: text("payment_method", { enum: ["cash", "mpesa"] }).notNull(),
  mpesaRef: text("mpesa_ref"),
  mpesaPhone: text("mpesa_phone"),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  profit: numeric("profit", { precision: 10, scale: 2 }).notNull(),
  status: text("status", { enum: ["pending", "completed", "failed"] }).notNull().default("completed"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const transactionItemsTable = pgTable("transaction_items", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id").notNull(),
  itemType: text("item_type", { enum: ["product", "service"] }).notNull(),
  itemId: integer("item_id").notNull(),
  itemName: text("item_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  buyingPrice: numeric("buying_price", { precision: 10, scale: 2 }),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mpesaCallbacksTable = pgTable("mpesa_callbacks", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id"),
  checkoutRequestId: text("checkout_request_id").notNull(),
  merchantRequestId: text("merchant_request_id").notNull(),
  resultCode: integer("result_code"),
  resultDesc: text("result_desc"),
  mpesaReceipt: text("mpesa_receipt"),
  phone: text("phone"),
  amount: numeric("amount", { precision: 10, scale: 2 }),
  rawPayload: text("raw_payload"),
  status: text("status", { enum: ["pending", "completed", "failed"] }).notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Pending M-Pesa transactions (awaiting callback)
export const pendingMpesaTable = pgTable("pending_mpesa", {
  id: serial("id").primaryKey(),
  checkoutRequestId: text("checkout_request_id").notNull().unique(),
  merchantRequestId: text("merchant_request_id").notNull(),
  phone: text("phone").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  attendantId: integer("attendant_id").notNull(),
  itemsJson: text("items_json").notNull(),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  profit: numeric("profit", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;

export const insertTransactionItemSchema = createInsertSchema(transactionItemsTable).omit({ id: true, createdAt: true });
export type InsertTransactionItem = z.infer<typeof insertTransactionItemSchema>;
export type TransactionItem = typeof transactionItemsTable.$inferSelect;
