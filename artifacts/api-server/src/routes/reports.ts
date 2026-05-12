import { Router, type IRouter } from "express";
import { db, transactionsTable, transactionItemsTable, usersTable } from "@workspace/db";
import { eq, and, gte, lt, desc } from "drizzle-orm";
import { GetReportSummaryQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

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

// GET /reports/summary
router.get("/reports/summary", async (req, res): Promise<void> => {
  const q = GetReportSummaryQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }

  let startDate: Date;
  let endDate: Date;

  if (q.data.date) {
    startDate = new Date(q.data.date + "T00:00:00.000Z");
    endDate = new Date(q.data.date + "T23:59:59.999Z");
  } else if (q.data.month) {
    const [year, month] = q.data.month.split("-").map(Number);
    startDate = new Date(year, month - 1, 1);
    endDate = new Date(year, month, 1);
  } else {
    // Default: today
    const now = new Date();
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    endDate = new Date(startDate.getTime() + 86400000);
  }

  const txs = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.status, "completed"),
        gte(transactionsTable.createdAt, startDate),
        lt(transactionsTable.createdAt, endDate)
      )
    )
    .orderBy(desc(transactionsTable.createdAt));

  const txIds = txs.map((t) => t.id);
  let allItems: any[] = [];
  if (txIds.length) {
    allItems = await db.select().from(transactionItemsTable);
    allItems = allItems.filter((i) => txIds.includes(i.transactionId));
  }

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  const transactions = txs.map((t) => {
    const items = allItems.filter((i) => i.transactionId === t.id);
    return formatTransaction(t, items, userMap[t.attendantId] ?? "Unknown");
  });

  const revenue = transactions.reduce((sum, t) => sum + t.total, 0);
  const profit = transactions.reduce((sum, t) => sum + t.profit, 0);
  const mpesaCount = transactions.filter((t) => t.paymentMethod === "mpesa").length;
  const cashCount = transactions.filter((t) => t.paymentMethod === "cash").length;

  res.json({ revenue, profit, mpesaCount, cashCount, transactions });
});

export default router;
