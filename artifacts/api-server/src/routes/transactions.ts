import { Router, type IRouter } from "express";
import { db, transactionsTable, transactionItemsTable, productsTable, usersTable } from "@workspace/db";
import { eq, and, gte, lt, desc } from "drizzle-orm";
import { CreateTransactionBody, ListTransactionsQueryParams } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function generateRef() {
  return `MCR-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function formatTransaction(t: any, items: any[], attendantName: string) {
  return {
    id: t.id,
    reference: t.reference,
    attendantId: t.attendantId,
    attendantName,
    paymentMethod: t.paymentMethod,
    mpesaRef: t.mpesaRef ?? null,
    mpesaPhone: t.mpesaPhone ?? null,
    subtotal: parseFloat(t.subtotal),
    total: parseFloat(t.total),
    profit: parseFloat(t.profit),
    status: t.status,
    notes: t.notes ?? null,
    createdAt: t.createdAt,
    items: items.map((i) => ({
      id: i.id,
      itemType: i.itemType,
      itemId: i.itemId,
      itemName: i.itemName,
      quantity: i.quantity,
      unitPrice: parseFloat(i.unitPrice),
      buyingPrice: i.buyingPrice ? parseFloat(i.buyingPrice) : null,
      subtotal: parseFloat(i.subtotal),
    })),
  };
}

// GET /transactions
router.get("/transactions", async (req, res): Promise<void> => {
  const q = ListTransactionsQueryParams.safeParse(req.query);
  const params = q.success ? q.data : {};

  let conditions: any[] = [];

  if (params.date) {
    const start = new Date(params.date + "T00:00:00.000Z");
    const end = new Date(params.date + "T23:59:59.999Z");
    conditions.push(gte(transactionsTable.createdAt, start));
    conditions.push(lt(transactionsTable.createdAt, end));
  } else if (params.month) {
    const [year, month] = params.month.split("-").map(Number);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);
    conditions.push(gte(transactionsTable.createdAt, start));
    conditions.push(lt(transactionsTable.createdAt, end));
  }

  const txs = await db
    .select()
    .from(transactionsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(transactionsTable.createdAt))
    .limit(params.limit ?? 1000);

  // Fetch items for each transaction
  const txIds = txs.map((t) => t.id);
  let allItems: any[] = [];
  if (txIds.length) {
    allItems = await db
      .select()
      .from(transactionItemsTable)
      .where(
        txIds.length === 1
          ? eq(transactionItemsTable.transactionId, txIds[0])
          : undefined
      );

    if (txIds.length > 1) {
      allItems = await db.select().from(transactionItemsTable);
      allItems = allItems.filter((i) => txIds.includes(i.transactionId));
    }
  }

  // Fetch attendant names
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  const result = txs.map((t) => {
    const items = allItems.filter((i) => i.transactionId === t.id);
    return formatTransaction(t, items, userMap[t.attendantId] ?? "Unknown");
  });

  res.json(result);
});

// POST /transactions
router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { attendantId, paymentMethod, mpesaRef, mpesaPhone, subtotal, total, profit, notes, items } = parsed.data;

  const reference = generateRef();

  const [tx] = await db
    .insert(transactionsTable)
    .values({
      reference,
      attendantId,
      paymentMethod,
      mpesaRef: mpesaRef ?? null,
      mpesaPhone: mpesaPhone ?? null,
      subtotal: String(subtotal),
      total: String(total),
      profit: String(profit),
      status: "completed",
      notes: notes ?? null,
    })
    .returning();

  // Insert items
  const itemRows = items.map((item) => ({
    transactionId: tx.id,
    itemType: item.itemType as "product" | "service",
    itemId: item.itemId,
    itemName: item.itemName,
    quantity: item.quantity,
    unitPrice: String(item.unitPrice),
    buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
    subtotal: String(item.subtotal),
  }));

  const insertedItems = await db.insert(transactionItemsTable).values(itemRows).returning();

  // Deduct stock for products
  for (const item of items) {
    if (item.itemType === "product") {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.itemId));
      if (product) {
        const newQty = Math.max(0, product.quantity - item.quantity);
        await db.update(productsTable).set({ quantity: newQty }).where(eq(productsTable.id, item.itemId));
      }
    }
  }

  const [attendant] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, attendantId));

  res.status(201).json(formatTransaction(tx, insertedItems, attendant?.name ?? "Unknown"));
});

export default router;
