import express from "express";
const router = express.Router();

import * as middlewares from "../middlewares/payment.middlewares";
import * as payment_ctrl from "../controllers/payment.controller";

router.post("/create", middlewares.validate, payment_ctrl.create_order);
router.post("/verify", payment_ctrl.verify_payment);

router.post("/refund/:paymentId", middlewares.validate, middlewares.isAdmin, payment_ctrl.refund_payment);
router.get("/admin/all", middlewares.validate, middlewares.isAdmin, payment_ctrl.get_all_payments);

export default router;
