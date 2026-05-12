import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import productsRouter from "./products";
import servicesRouter from "./services";
import transactionsRouter from "./transactions";
import staffRouter from "./staff";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import mpesaRouter from "./mpesa";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(productsRouter);
router.use(servicesRouter);
router.use(transactionsRouter);
router.use(staffRouter);
router.use(dashboardRouter);
router.use(reportsRouter);
router.use(mpesaRouter);

export default router;
