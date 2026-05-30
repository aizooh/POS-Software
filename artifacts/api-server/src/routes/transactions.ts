import { Router } from "express";
import { eq, and, sql, gte, lte, desc } from "drizzle-orm";
import { db, schema } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function formatTransaction(tx: typeof schema.transactions.$inferSelect, items: typeof schema.transactionItems.$inferSelect[]) {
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
      subtotal: Number(item.subtotal),
    })),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const { date, month, limit } = req.query as { date?: string; month?: string; limit?: string };
  let txs = await db
    .select()
    .from(schema.transactions)
    .orderBy(desc(schema.transactions.createdAt))
    .limit(limit ? Number(limit) : 500);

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
      const items = await db
        .select()
        .from(schema.transactionItems)
        .where(eq(schema.transactionItems.transactionId, tx.id));
      return formatTransaction(tx, items);
    })
  );
  res.json(result);
});

router.post("/", requireAuth, async (req, res) => {
  const body = req.body as {
    attendantId: number;
    paymentMethod: "cash" | "mpesa";
    mpesaRef?: string | null;
    mpesaPhone?: string | null;
    subtotal: number;
    total: number;
    profit: number;
    notes?: string | null;
    items: {
      itemType: "product" | "service";
      itemId: number;
      itemName: string;
      quantity: number;
      unitPrice: number;
      buyingPrice?: number | null;
      subtotal: number;
    }[];
  };

  const reference = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const [user] = await db
    .select({ name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.id, body.attendantId));

  const [tx] = await db
    .insert(schema.transactions)
    .values({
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
      notes: body.notes ?? null,
    })
    .returning();

  const items = await db
    .insert(schema.transactionItems)
    .values(
      body.items.map((item) => ({
        transactionId: tx.id,
        itemType: item.itemType,
        itemId: item.itemId,
        itemName: item.itemName,
        quantity: item.quantity,
        unitPrice: String(item.unitPrice),
        buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
        subtotal: String(item.subtotal),
      }))
    )
    .returning();

  for (const item of body.items) {
    if (item.itemType === "product") {
      await db
        .update(schema.products)
        .set({ quantity: sql`${schema.products.quantity} - ${item.quantity}` })
        .where(eq(schema.products.id, item.itemId));
    }
  }

  res.status(201).json(formatTransaction(tx, items));
});

export default router;
