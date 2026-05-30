import { Router } from "express";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, schema } from "../db.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAdmin, async (req, res) => {
  const staff = await db.select().from(schema.users);
  res.json(
    staff.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
    }))
  );
});

router.post("/", requireAdmin, async (req, res) => {
  const { name, pin } = req.body as { name: string; pin: string };
  const pinHash = await bcrypt.hash(pin, 10);
  const [user] = await db
    .insert(schema.users)
    .values({ name, pinHash, role: "attendant" })
    .returning();
  res.status(201).json({
    id: user.id,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/:id/pin", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { pin } = req.body as { pin: string };
  const pinHash = await bcrypt.hash(pin, 10);
  await db.update(schema.users).set({ pinHash }).where(eq(schema.users.id, id));
  res.json({ ok: true });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  await db.update(schema.users).set({ isActive: false }).where(eq(schema.users.id, id));
  res.json({ ok: true });
});

export default router;
