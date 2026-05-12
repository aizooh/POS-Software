import { Router, type IRouter } from "express";
import { db, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/services", async (req, res): Promise<void> => {
  const services = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.isActive, true))
    .orderBy(servicesTable.category);

  res.json(
    services.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      pricePerUnit: parseFloat(s.pricePerUnit),
      unit: s.unit,
      icon: s.icon,
      isActive: s.isActive,
    }))
  );
});

export default router;
