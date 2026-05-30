import { Router, type IRouter } from "express";
import { db, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

const router: IRouter = Router();

const serviceInputSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  pricePerUnit: z.number().positive(),
  unit: z.string().min(1),
  icon: z.string().optional(),
});

function formatService(s: typeof servicesTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    category: s.category,
    pricePerUnit: parseFloat(s.pricePerUnit),
    unit: s.unit,
    icon: s.icon,
    isActive: s.isActive,
  };
}

router.get("/services", async (req, res): Promise<void> => {
  const services = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.isActive, true))
    .orderBy(servicesTable.category);

  res.json(services.map(formatService));
});

router.post("/services", async (req, res): Promise<void> => {
  const parsed = serviceInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { name, category, pricePerUnit, unit, icon } = parsed.data;
  const [created] = await db
    .insert(servicesTable)
    .values({
      name,
      category,
      pricePerUnit: pricePerUnit.toString(),
      unit,
      icon: icon ?? "monitor",
      isActive: true,
    })
    .returning();

  res.status(201).json(formatService(created));
});

router.put("/services/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const parsed = serviceInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { name, category, pricePerUnit, unit, icon } = parsed.data;
  const [updated] = await db
    .update(servicesTable)
    .set({
      name,
      category,
      pricePerUnit: pricePerUnit.toString(),
      unit,
      icon: icon ?? "monitor",
    })
    .where(eq(servicesTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  res.json(formatService(updated));
});

router.delete("/services/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [deleted] = await db
    .update(servicesTable)
    .set({ isActive: false })
    .where(eq(servicesTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  res.status(204).send();
});

export default router;
