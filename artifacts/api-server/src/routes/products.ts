import { Router } from "express";
import { eq, and, ilike, or } from "drizzle-orm";
import { db, schema } from "../db.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const { search, category } = req.query as { search?: string; category?: string };
  let conditions = [eq(schema.products.isActive, true)];
  if (category) {
    conditions.push(eq(schema.products.category, category));
  }
  let products = await db
    .select()
    .from(schema.products)
    .where(and(...conditions));
  if (search) {
    const s = search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(s) || p.category.toLowerCase().includes(s)
    );
  }
  res.json(
    products.map((p) => ({
      ...p,
      buyingPrice: Number(p.buyingPrice),
      sellingPrice: Number(p.sellingPrice),
      createdAt: p.createdAt?.toISOString(),
    }))
  );
});

router.post("/", requireAdmin, async (req, res) => {
  const { name, category, buyingPrice, sellingPrice, quantity, lowStockThreshold } =
    req.body as {
      name: string;
      category: string;
      buyingPrice: number;
      sellingPrice: number;
      quantity: number;
      lowStockThreshold?: number;
    };
  const [product] = await db
    .insert(schema.products)
    .values({
      name,
      category,
      buyingPrice: String(buyingPrice),
      sellingPrice: String(sellingPrice),
      quantity,
      lowStockThreshold: lowStockThreshold ?? 5,
    })
    .returning();
  res.status(201).json({
    ...product,
    buyingPrice: Number(product.buyingPrice),
    sellingPrice: Number(product.sellingPrice),
    createdAt: product.createdAt?.toISOString(),
  });
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const updates = req.body as {
    name?: string;
    category?: string;
    buyingPrice?: number;
    sellingPrice?: number;
    quantity?: number;
    lowStockThreshold?: number;
    isActive?: boolean;
  };
  const patch: Record<string, unknown> = {};
  if (updates.name !== undefined) patch.name = updates.name;
  if (updates.category !== undefined) patch.category = updates.category;
  if (updates.buyingPrice !== undefined) patch.buyingPrice = String(updates.buyingPrice);
  if (updates.sellingPrice !== undefined) patch.sellingPrice = String(updates.sellingPrice);
  if (updates.quantity !== undefined) patch.quantity = updates.quantity;
  if (updates.lowStockThreshold !== undefined) patch.lowStockThreshold = updates.lowStockThreshold;
  if (updates.isActive !== undefined) patch.isActive = updates.isActive;
  const [product] = await db
    .update(schema.products)
    .set(patch)
    .where(eq(schema.products.id, id))
    .returning();
  if (!product) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    ...product,
    buyingPrice: Number(product.buyingPrice),
    sellingPrice: Number(product.sellingPrice),
    createdAt: product.createdAt?.toISOString(),
  });
});

export default router;
