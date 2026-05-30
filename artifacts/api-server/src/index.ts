import express from "express";
import session from "express-session";
import cors from "cors";
import pinoHttp from "pino-http";
import { logger } from "./logger.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import serviceRoutes from "./routes/services.js";
import transactionRoutes from "./routes/transactions.js";
import dashboardRoutes from "./routes/dashboard.js";
import reportRoutes from "./routes/reports.js";
import staffRoutes from "./routes/staff.js";
import mpesaRoutes from "./routes/mpesa.js";

const app = express();
const PORT = process.env.PORT ?? "8080";

app.use(pinoHttp({ logger }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET ?? "dev-secret-change-in-prod",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: "lax",
    },
  })
);

app.get("/api/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/mpesa", mpesaRoutes);

app.listen(PORT, () => {
  logger.info({ port: PORT }, "API server started");
});

export default app;
