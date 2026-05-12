import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, and, ilike, or } from "drizzle-orm";
import { CreateProductBody, UpdateProductBody, UpdateProductParams, DeleteProductParams, ListProductsQueryParams } from "@workspace/api-zod";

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

// GET /products
router.get("/products", async (req, res): Promise<void> => {
  const q = ListProductsQueryParams.safeParse(req.query);
  const search = q.success ? q.data.search : undefined;
  const category = q.success ? q.data.category : undefined;

  let products = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.isActive, true))
    .orderBy(productsTable.name);

  if (search) {
    const s = search.toLowerCase();
    products = products.filter(
      (p) => p.name.toLowerCase().includes(s) || p.category.toLowerCase().includes(s)
    );
  }
  if (category) {
    products = products.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }

  res.json(products.map(formatProduct));
});

// POST /products
router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .insert(productsTable)
    .values({
      name: parsed.data.name,
      category: parsed.data.category,
      buyingPrice: String(parsed.data.buyingPrice),
      sellingPrice: String(parsed.data.sellingPrice),
      quantity: parsed.data.quantity,
      lowStockThreshold: parsed.data.lowStockThreshold ?? 3,
    })
    .returning();

  res.status(201).json(formatProduct(product));
});

// PATCH /products/:id
router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: any = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.category !== undefined) updateData.category = parsed.data.category;
  if (parsed.data.buyingPrice !== undefined) updateData.buyingPrice = String(parsed.data.buyingPrice);
  if (parsed.data.sellingPrice !== undefined) updateData.sellingPrice = String(parsed.data.sellingPrice);
  if (parsed.data.quantity !== undefined) updateData.quantity = parsed.data.quantity;
  if (parsed.data.lowStockThreshold !== undefined) updateData.lowStockThreshold = parsed.data.lowStockThreshold;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;

  const [product] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

// DELETE /products/:id — soft delete
router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const [product] = await db
    .update(productsTable)
    .set({ isActive: false, quantity: 0 })
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
