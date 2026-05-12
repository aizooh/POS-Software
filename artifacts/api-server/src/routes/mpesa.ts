import { Router, type IRouter } from "express";
import { db, transactionsTable, transactionItemsTable, productsTable, mpesaCallbacksTable, pendingMpesaTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";
import { InitiateMpesaBody, GetMpesaStatusParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return "254" + digits.slice(1);
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("7") || digits.startsWith("1")) return "254" + digits;
  return digits;
}

function generateRef() {
  return `MCR-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

async function getMpesaToken(): Promise<string> {
  const consumerKey = process.env.MPESA_CONSUMER_KEY || "";
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET || "";
  const env = process.env.MPESA_ENV || "sandbox";
  const baseUrl = env === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

  const credentials = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const response = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` },
  });
  const data = await response.json() as any;
  return data.access_token;
}

// POST /mpesa/initiate
router.post("/mpesa/initiate", async (req, res): Promise<void> => {
  const parsed = InitiateMpesaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, amount, attendantId, transactionItems, subtotal, profit } = parsed.data;
  const formattedPhone = formatPhone(phone);

  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const shortcode = process.env.MPESA_SHORTCODE;
  const passkey = process.env.MPESA_PASSKEY;
  const callbackUrl = process.env.MPESA_CALLBACK_URL;
  const mpesaEnv = process.env.MPESA_ENV || "sandbox";

  // If M-Pesa is not configured, use sandbox mock
  if (!consumerKey || !consumerSecret || !shortcode || !passkey || !callbackUrl) {
    logger.warn("M-Pesa not configured — using mock response");
    const mockCheckoutId = `ws_CO_MOCK_${Date.now()}`;
    const mockMerchantId = `MCR_${Date.now()}`;

    // Store pending transaction
    await db.insert(pendingMpesaTable).values({
      checkoutRequestId: mockCheckoutId,
      merchantRequestId: mockMerchantId,
      phone: formattedPhone,
      amount: String(amount),
      attendantId,
      itemsJson: JSON.stringify(transactionItems),
      subtotal: String(subtotal ?? amount),
      profit: String(profit ?? 0),
    });

    res.json({
      checkoutRequestId: mockCheckoutId,
      merchantRequestId: mockMerchantId,
      responseCode: "0",
      customerMessage: "Success. Request accepted for processing",
    });
    return;
  }

  try {
    const baseUrl = mpesaEnv === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

    const token = await getMpesaToken();
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

    const payload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: process.env.MPESA_STK_TYPE || "CustomerPayBillOnline",
      Amount: Math.ceil(amount),
      PartyA: formattedPhone,
      PartyB: shortcode,
      PhoneNumber: formattedPhone,
      CallBackURL: callbackUrl,
      AccountReference: "Mamicar",
      TransactionDesc: "Payment",
    };

    const response = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json() as any;

    if (data.ResponseCode !== "0") {
      res.status(400).json({ error: data.ResponseDescription || "STK push failed" });
      return;
    }

    // Store pending transaction
    await db.insert(pendingMpesaTable).values({
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      phone: formattedPhone,
      amount: String(amount),
      attendantId,
      itemsJson: JSON.stringify(transactionItems),
      subtotal: String(subtotal ?? amount),
      profit: String(profit ?? 0),
    });

    res.json({
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      responseCode: data.ResponseCode,
      customerMessage: data.CustomerMessage,
    });
  } catch (err) {
    logger.error({ err }, "M-Pesa STK push failed");
    res.status(500).json({ error: "Failed to initiate M-Pesa payment" });
  }
});

// POST /mpesa/callback — public, no auth
router.post("/mpesa/callback", async (req, res): Promise<void> => {
  const payload = req.body;
  logger.info({ payload }, "M-Pesa callback received");

  try {
    const body = payload?.Body?.stkCallback;
    if (!body) {
      res.json({ ResultCode: 0, ResultDesc: "Accepted" });
      return;
    }

    const { CheckoutRequestID, MerchantRequestID, ResultCode, ResultDesc } = body;
    const success = ResultCode === 0;
    const mpesaReceipt = success
      ? body.CallbackMetadata?.Item?.find((i: any) => i.Name === "MpesaReceiptNumber")?.Value
      : null;
    const amount = success
      ? body.CallbackMetadata?.Item?.find((i: any) => i.Name === "Amount")?.Value
      : null;
    const phone = success
      ? body.CallbackMetadata?.Item?.find((i: any) => i.Name === "PhoneNumber")?.Value
      : null;

    // Log callback
    await db.insert(mpesaCallbacksTable).values({
      checkoutRequestId: CheckoutRequestID,
      merchantRequestId: MerchantRequestID,
      resultCode: ResultCode,
      resultDesc: ResultDesc,
      mpesaReceipt: mpesaReceipt ?? null,
      phone: String(phone ?? ""),
      amount: amount ? String(amount) : null,
      rawPayload: JSON.stringify(payload),
      status: success ? "completed" : "failed",
    });

    if (success) {
      // Find pending transaction
      const [pending] = await db
        .select()
        .from(pendingMpesaTable)
        .where(eq(pendingMpesaTable.checkoutRequestId, CheckoutRequestID));

      if (pending) {
        const items = JSON.parse(pending.itemsJson);
        const reference = generateRef();

        const [tx] = await db
          .insert(transactionsTable)
          .values({
            reference,
            attendantId: pending.attendantId,
            paymentMethod: "mpesa",
            mpesaRef: mpesaReceipt ?? null,
            mpesaPhone: pending.phone,
            subtotal: pending.subtotal,
            total: pending.amount,
            profit: pending.profit,
            status: "completed",
          })
          .returning();

        const itemRows = items.map((item: any) => ({
          transactionId: tx.id,
          itemType: item.itemType as "product" | "service",
          itemId: item.itemId,
          itemName: item.itemName,
          quantity: item.quantity,
          unitPrice: String(item.unitPrice),
          buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
          subtotal: String(item.subtotal),
        }));

        await db.insert(transactionItemsTable).values(itemRows);

        // Deduct stock
        for (const item of items) {
          if (item.itemType === "product") {
            const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.itemId));
            if (product) {
              const newQty = Math.max(0, product.quantity - item.quantity);
              await db.update(productsTable).set({ quantity: newQty }).where(eq(productsTable.id, item.itemId));
            }
          }
        }

        // Update callback with transaction ID
        await db
          .update(mpesaCallbacksTable)
          .set({ transactionId: tx.id })
          .where(eq(mpesaCallbacksTable.checkoutRequestId, CheckoutRequestID));
      }
    }
  } catch (err) {
    logger.error({ err }, "Error processing M-Pesa callback");
  }

  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

// GET /mpesa/status/:checkoutRequestId
router.get("/mpesa/status/:checkoutRequestId", async (req, res): Promise<void> => {
  const params = GetMpesaStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid checkout request ID" });
    return;
  }

  const [callback] = await db
    .select()
    .from(mpesaCallbacksTable)
    .where(eq(mpesaCallbacksTable.checkoutRequestId, params.data.checkoutRequestId))
    .orderBy(mpesaCallbacksTable.createdAt);

  if (!callback) {
    // Still pending
    res.json({ status: "pending", mpesaRef: null, transactionId: null });
    return;
  }

  // For mock/sandbox, simulate success after 10 seconds
  const [pending] = await db
    .select()
    .from(pendingMpesaTable)
    .where(eq(pendingMpesaTable.checkoutRequestId, params.data.checkoutRequestId));

  if (pending) {
    const age = Date.now() - new Date(pending.createdAt).getTime();
    if (age < 10000) {
      res.json({ status: "pending", mpesaRef: null, transactionId: null });
      return;
    }

    // Auto-complete mock transaction
    const reference = generateRef();
    const mockReceipt = `MCK${Date.now().toString().slice(-8)}`;
    const items = JSON.parse(pending.itemsJson);

    const [tx] = await db
      .insert(transactionsTable)
      .values({
        reference,
        attendantId: pending.attendantId,
        paymentMethod: "mpesa",
        mpesaRef: mockReceipt,
        mpesaPhone: pending.phone,
        subtotal: pending.subtotal,
        total: pending.amount,
        profit: pending.profit,
        status: "completed",
      })
      .returning();

    const itemRows = items.map((item: any) => ({
      transactionId: tx.id,
      itemType: item.itemType as "product" | "service",
      itemId: item.itemId,
      itemName: item.itemName,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      buyingPrice: item.buyingPrice != null ? String(item.buyingPrice) : null,
      subtotal: String(item.subtotal),
    }));

    await db.insert(transactionItemsTable).values(itemRows);

    for (const item of items) {
      if (item.itemType === "product") {
        const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.itemId));
        if (product) {
          const newQty = Math.max(0, product.quantity - item.quantity);
          await db.update(productsTable).set({ quantity: newQty }).where(eq(productsTable.id, item.itemId));
        }
      }
    }

    await db.delete(pendingMpesaTable).where(eq(pendingMpesaTable.checkoutRequestId, params.data.checkoutRequestId));

    res.json({ status: "completed", mpesaRef: mockReceipt, transactionId: tx.id });
    return;
  }

  res.json({
    status: callback.status,
    mpesaRef: callback.mpesaReceipt ?? null,
    transactionId: callback.transactionId ?? null,
  });
});

export default router;
