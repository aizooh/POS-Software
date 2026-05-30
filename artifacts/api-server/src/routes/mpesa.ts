import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, schema } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { logger } from "../logger.js";

const router = Router();

const MOCK_MODE =
  !process.env.MPESA_CONSUMER_KEY || !process.env.MPESA_CONSUMER_SECRET;

async function getMpesaToken(): Promise<string> {
  const key = process.env.MPESA_CONSUMER_KEY!;
  const secret = process.env.MPESA_CONSUMER_SECRET!;
  const credentials = Buffer.from(`${key}:${secret}`).toString("base64");
  const resp = await fetch(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    { headers: { Authorization: `Basic ${credentials}` } }
  );
  const data = (await resp.json()) as { access_token: string };
  return data.access_token;
}

router.post("/initiate", requireAuth, async (req, res) => {
  const { phone, amount, attendantId, transactionItems, subtotal, profit } = req.body as {
    phone: string;
    amount: number;
    attendantId: number;
    transactionItems: {
      itemType: "product" | "service";
      itemId: number;
      itemName: string;
      quantity: number;
      unitPrice: number;
      buyingPrice?: number | null;
      subtotal: number;
    }[];
    subtotal?: number;
    profit?: number;
  };

  if (MOCK_MODE) {
    const checkoutRequestId = `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const merchantRequestId = `mock-merchant-${Date.now()}`;

    const reference = `MPE-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const [user] = await db
      .select({ name: schema.users.name })
      .from(schema.users)
      .where(eq(schema.users.id, attendantId));

    const totalAmount = amount;
    const totalProfit = profit ?? 0;
    const totalSubtotal = subtotal ?? amount;

    await db.insert(schema.mpesaPendingPayments).values({
      checkoutRequestId,
      merchantRequestId,
      attendantId,
      phone,
      amount: String(totalAmount),
      subtotal: String(totalSubtotal),
      profit: String(totalProfit),
      attendantName: user?.name ?? "Unknown",
      items: JSON.stringify(transactionItems),
      status: "pending",
      reference,
    });

    setTimeout(async () => {
      try {
        const [payment] = await db
          .select()
          .from(schema.mpesaPendingPayments)
          .where(eq(schema.mpesaPendingPayments.checkoutRequestId, checkoutRequestId));
        if (!payment || payment.status !== "pending") return;

        const items = JSON.parse(payment.items as string);
        const [tx] = await db
          .insert(schema.transactions)
          .values({
            reference: payment.reference,
            attendantId: payment.attendantId,
            attendantName: payment.attendantName,
            paymentMethod: "mpesa",
            mpesaRef: `MOCK${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
            mpesaPhone: payment.phone,
            subtotal: payment.subtotal,
            total: payment.amount,
            profit: payment.profit,
            status: "completed",
          })
          .returning();

        await db.insert(schema.transactionItems).values(
          items.map((item: typeof transactionItems[number]) => ({
            transactionId: tx.id,
            itemType: item.itemType,
            itemId: item.itemId,
            itemName: item.itemName,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
            subtotal: String(item.subtotal),
          }))
        );

        await db
          .update(schema.mpesaPendingPayments)
          .set({ status: "completed", transactionId: tx.id, mpesaRef: tx.mpesaRef })
          .where(eq(schema.mpesaPendingPayments.checkoutRequestId, checkoutRequestId));

        for (const item of items) {
          if (item.itemType === "product") {
            const { sql } = await import("drizzle-orm");
            await db
              .update(schema.products)
              .set({ quantity: sql`${schema.products.quantity} - ${item.quantity}` })
              .where(eq(schema.products.id, item.itemId));
          }
        }
        logger.info({ checkoutRequestId }, "Mock M-Pesa payment auto-completed");
      } catch (err) {
        logger.error({ err, checkoutRequestId }, "Mock M-Pesa completion failed");
      }
    }, 5000);

    res.json({
      checkoutRequestId,
      merchantRequestId,
      responseCode: "0",
      customerMessage: "Success. Request accepted for processing (MOCK MODE)",
    });
    return;
  }

  try {
    const token = await getMpesaToken();
    const shortcode = process.env.MPESA_SHORTCODE ?? "174379";
    const passkey = process.env.MPESA_PASSKEY ?? "";
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
    const callbackUrl = process.env.MPESA_CALLBACK_URL ?? "https://example.com/callback";

    const cleanPhone = phone.replace(/^0/, "254").replace(/^\+/, "");
    const resp = await fetch("https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: Math.ceil(amount),
        PartyA: cleanPhone,
        PartyB: shortcode,
        PhoneNumber: cleanPhone,
        CallBackURL: callbackUrl,
        AccountReference: "MamicarPOS",
        TransactionDesc: "Payment",
      }),
    });
    const data = (await resp.json()) as {
      CheckoutRequestID: string;
      MerchantRequestID: string;
      ResponseCode: string;
      CustomerMessage: string;
    };
    res.json({
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      responseCode: data.ResponseCode,
      customerMessage: data.CustomerMessage,
    });
  } catch (err) {
    logger.error({ err }, "M-Pesa initiate error");
    res.status(500).json({ error: "M-Pesa request failed" });
  }
});

router.get("/status/:checkoutRequestId", requireAuth, async (req, res) => {
  const { checkoutRequestId } = req.params;
  const [payment] = await db
    .select()
    .from(schema.mpesaPendingPayments)
    .where(eq(schema.mpesaPendingPayments.checkoutRequestId, checkoutRequestId));
  if (!payment) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    status: payment.status,
    mpesaRef: payment.mpesaRef,
    transactionId: payment.transactionId,
  });
});

export default router;
