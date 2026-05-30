import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, schema } from "../db.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const services = await db
    .select()
    .from(schema.services)
    .where(eq(schema.services.isActive, true));
  res.json(
    services.map((s) => ({
      ...s,
      pricePerUnit: Number(s.pricePerUnit),
    }))
  );
});

router.post("/", requireAdmin, async (req, res) => {
  const { name, category, pricePerUnit, unit, icon } = req.body as {
    name: string;
    category: string;
    pricePerUnit: number;
    unit: string;
    icon?: string;
  };
  const [service] = await db
    .insert(schema.services)
    .values({
      name,
      category,
      pricePerUnit: String(pricePerUnit),
      unit,
      icon: icon ?? "Monitor",
    })
    .returning();
  res.status(201).json({ ...service, pricePerUnit: Number(service.pricePerUnit) });
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { name, category, pricePerUnit, unit, icon } = req.body as {
    name?: string;
    category?: string;
    pricePerUnit?: number;
    unit?: string;
    icon?: string;
  };
  const patch: Record<string, unknown> = {};
  if (name !== undefined) patch.name = name;
  if (category !== undefined) patch.category = category;
  if (pricePerUnit !== undefined) patch.pricePerUnit = String(pricePerUnit);
  if (unit !== undefined) patch.unit = unit;
  if (icon !== undefined) patch.icon = icon;
  const [service] = await db
    .update(schema.services)
    .set(patch)
    .where(eq(schema.services.id, id))
    .returning();
  if (!service) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ ...service, pricePerUnit: Number(service.pricePerUnit) });
});

export default router;
