import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import bcrypt from "bcryptjs";
import { users, products, services } from "./schema.js";

const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function seed() {
  console.log("Seeding database...");

  const adminHash = await bcrypt.hash("1234", 10);
  const janeHash = await bcrypt.hash("0000", 10);

  await db.insert(users).values([
    { name: "Admin", pinHash: adminHash, role: "admin" },
    { name: "Jane Wanjiku", pinHash: janeHash, role: "attendant" },
  ]).onConflictDoNothing();

  await db.insert(products).values([
    { name: "USB Type-C Cable 1m", category: "Cables", buyingPrice: "100", sellingPrice: "200", quantity: 20, lowStockThreshold: 5 },
    { name: "USB-A to USB-B Cable", category: "Cables", buyingPrice: "80", sellingPrice: "150", quantity: 15, lowStockThreshold: 5 },
    { name: "HDMI Cable 1.5m", category: "Cables", buyingPrice: "200", sellingPrice: "350", quantity: 10, lowStockThreshold: 3 },
    { name: "Wireless Mouse", category: "Peripherals", buyingPrice: "500", sellingPrice: "900", quantity: 8, lowStockThreshold: 3 },
    { name: "USB Hub 4-Port", category: "Peripherals", buyingPrice: "300", sellingPrice: "550", quantity: 12, lowStockThreshold: 4 },
    { name: "Flash Drive 16GB", category: "Storage", buyingPrice: "350", sellingPrice: "600", quantity: 25, lowStockThreshold: 10 },
    { name: "Flash Drive 32GB", category: "Storage", buyingPrice: "500", sellingPrice: "900", quantity: 20, lowStockThreshold: 8 },
    { name: "Earphones", category: "Audio", buyingPrice: "250", sellingPrice: "450", quantity: 10, lowStockThreshold: 3 },
    { name: "Screen Cleaning Kit", category: "Accessories", buyingPrice: "150", sellingPrice: "300", quantity: 15, lowStockThreshold: 5 },
    { name: "Laptop Bag Sleeve 13\"", category: "Bags", buyingPrice: "700", sellingPrice: "1200", quantity: 6, lowStockThreshold: 2 },
  ]).onConflictDoNothing();

  await db.insert(services).values([
    { name: "Internet Browsing", category: "Cyber", pricePerUnit: "30", unit: "hour", icon: "Wifi" },
    { name: "Printing (B&W)", category: "Printing", pricePerUnit: "5", unit: "page", icon: "Printer" },
    { name: "Printing (Color)", category: "Printing", pricePerUnit: "20", unit: "page", icon: "Printer" },
    { name: "Scanning", category: "Scanning", pricePerUnit: "20", unit: "page", icon: "Camera" },
    { name: "Photocopying", category: "Printing", pricePerUnit: "5", unit: "page", icon: "FileText" },
    { name: "CV Typing", category: "Typing", pricePerUnit: "50", unit: "page", icon: "FileText" },
    { name: "File Transfer (USB)", category: "Transfer", pricePerUnit: "30", unit: "session", icon: "HardDrive" },
    { name: "Computer Gaming", category: "Gaming", pricePerUnit: "50", unit: "hour", icon: "Monitor" },
    { name: "Headset Rental", category: "Rental", pricePerUnit: "20", unit: "hour", icon: "Headphones" },
  ]).onConflictDoNothing();

  console.log("Seed complete.");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
