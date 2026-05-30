import { Router } from "express";
import { eq, and, gte, lt, sql, desc } from "drizzle-orm";
import { db, schema } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const allTxs = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.status, "completed"));

  const todayTxs = allTxs.filter((t) => t.createdAt >= todayStart && t.createdAt < todayEnd);
  const monthTxs = allTxs.filter((t) => t.createdAt >= monthStart && t.createdAt < monthEnd);

  const todayRevenue = todayTxs.reduce((s, t) => s + Number(t.total), 0);
  const todayProfit = todayTxs.reduce((s, t) => s + Number(t.profit), 0);
  const monthlyRevenue = monthTxs.reduce((s, t) => s + Number(t.total), 0);

  const todayCash = todayTxs.filter((t) => t.paymentMethod === "cash");
  const todayMpesa = todayTxs.filter((t) => t.paymentMethod === "mpesa");

  const cashRevenue = todayCash.reduce((s, t) => s + Number(t.total), 0);
  const mpesaRevenue = todayMpesa.reduce((s, t) => s + Number(t.total), 0);

  const lowStockCount = await db
    .select()
    .from(schema.products)
    .where(
      and(
        eq(schema.products.isActive, true),
        sql`${schema.products.quantity} <= ${schema.products.lowStockThreshold}`
      )
    );

  const recent = allTxs
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 10);

  const recentWithItems = await Promise.all(
    recent.map(async (tx) => {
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

  res.json({
    todayRevenue,
    todayProfit,
    monthlyRevenue,
    lowStockCount: lowStockCount.length,
    cashRevenue,
    mpesaRevenue,
    cashCount: todayCash.length,
    mpesaCount: todayMpesa.length,
    recentTransactions: recentWithItems,
  });
});

export default router;
