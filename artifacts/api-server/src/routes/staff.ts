import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateStaffBody, DeleteStaffParams, UpdateStaffPinParams, UpdateStaffPinBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatUser(u: any) {
  return {
    id: u.id,
    name: u.name,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
  };
}

// GET /staff
router.get("/staff", async (req, res): Promise<void> => {
  const staff = await db.select().from(usersTable).orderBy(usersTable.name);
  res.json(staff.map(formatUser));
});

// POST /staff
router.post("/staff", async (req, res): Promise<void> => {
  const parsed = CreateStaffBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const hashedPin = await bcrypt.hash(parsed.data.pin, 10);
  const [user] = await db
    .insert(usersTable)
    .values({
      name: parsed.data.name,
      role: "attendant",
      pin: hashedPin,
      isActive: true,
    })
    .returning();

  res.status(201).json(formatUser(user));
});

// DELETE /staff/:id
router.delete("/staff/:id", async (req, res): Promise<void> => {
  const params = DeleteStaffParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid staff ID" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, params.data.id));
  if (!user) {
    res.status(404).json({ error: "Staff member not found" });
    return;
  }

  if (user.role === "admin") {
    res.status(400).json({ error: "Cannot delete admin accounts" });
    return;
  }

  await db.update(usersTable).set({ isActive: false }).where(eq(usersTable.id, params.data.id));
  res.sendStatus(204);
});

// PATCH /staff/:id/pin
router.patch("/staff/:id/pin", async (req, res): Promise<void> => {
  const params = UpdateStaffPinParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid staff ID" });
    return;
  }

  const parsed = UpdateStaffPinBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, params.data.id));
  if (!user) {
    res.status(404).json({ error: "Staff member not found" });
    return;
  }

  const hashedPin = await bcrypt.hash(parsed.data.pin, 10);
  await db.update(usersTable).set({ pin: hashedPin }).where(eq(usersTable.id, params.data.id));

  res.json({ ok: true });
});

export default router;
