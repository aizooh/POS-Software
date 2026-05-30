import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, schema } from "../db.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAdmin, async (req, res) => {
  const { date, month } = req.query as { date?: string; month?: string };

  let allTxs = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.status, "completed"));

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
    allTxs
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map(async (tx) => {
        const items = await db
          .select()
          .from(schema.transactionItems)
          .where(eq(schema.transactionItems.transactionId, tx.id));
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
            subtotal: Number(i.subtotal),
          })),
        };
      })
  );

  res.json({ revenue, profit, mpesaCount, cashCount, transactions: txsWithItems });
});

export default router;
