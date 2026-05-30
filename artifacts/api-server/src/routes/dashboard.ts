import { Router, type IRouter } from "express";
import { db, transactionsTable, transactionItemsTable, productsTable, usersTable } from "@workspace/db";
import { eq, and, gte, lt, lte, sql, desc } from "drizzle-orm";

const router: IRouter = Router();

function formatProduct(p: any) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    buyingPrice: parseFloat(p.buyingPrice),
    sellingPrice: parseFloat(p.sellingPrice),
    quantity: p.quantity,
    lowStockThreshold: p.lowStockThreshold,
    isActive: p.isActive,
    createdAt: p.createdAt,
  };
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

// GET /dashboard/stats
router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const todayTxs = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.status, "completed"),
        gte(transactionsTable.createdAt, todayStart),
        lt(transactionsTable.createdAt, todayEnd)
      )
    );

  const monthlyTxs = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.status, "completed"),
        gte(transactionsTable.createdAt, monthStart),
        lt(transactionsTable.createdAt, monthEnd)
      )
    );

  const todayRevenue = todayTxs.reduce((sum, t) => sum + parseFloat(t.total), 0);
  const todayProfit = todayTxs.reduce((sum, t) => sum + parseFloat(t.profit), 0);
  const monthlyRevenue = monthlyTxs.reduce((sum, t) => sum + parseFloat(t.total), 0);

  const cashTxs = todayTxs.filter((t) => t.paymentMethod === "cash");
  const mpesaTxs = todayTxs.filter((t) => t.paymentMethod === "mpesa");
  const cashRevenue = cashTxs.reduce((sum, t) => sum + parseFloat(t.total), 0);
  const mpesaRevenue = mpesaTxs.reduce((sum, t) => sum + parseFloat(t.total), 0);
  const cashCount = cashTxs.length;
  const mpesaCount = mpesaTxs.length;

  const allProducts = await db.select().from(productsTable).where(eq(productsTable.isActive, true));
  const lowStockCount = allProducts.filter((p) => p.quantity <= p.lowStockThreshold).length;

  // Recent 10 transactions
  const recent = await db
    .select()
    .from(transactionsTable)
    .orderBy(desc(transactionsTable.createdAt))
    .limit(10);

  const recentIds = recent.map((t) => t.id);
  let allItems: any[] = [];
  if (recentIds.length) {
    allItems = await db.select().from(transactionItemsTable);
    allItems = allItems.filter((i) => recentIds.includes(i.transactionId));
  }

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  const recentTransactions = recent.map((t) => {
    const items = allItems.filter((i) => i.transactionId === t.id);
    return formatTransaction(t, items, userMap[t.attendantId] ?? "Unknown");
  });

  res.json({
    todayRevenue,
    todayProfit,
    monthlyRevenue,
    lowStockCount,
    cashRevenue,
    mpesaRevenue,
    cashCount,
    mpesaCount,
    recentTransactions,
  });
});

// GET /dashboard/low-stock
router.get("/dashboard/low-stock", async (req, res): Promise<void> => {
  const products = await db.select().from(productsTable).where(eq(productsTable.isActive, true));
  const lowStock = products.filter((p) => p.quantity <= p.lowStockThreshold);
  res.json(lowStock.map(formatProduct));
});

export default router;
