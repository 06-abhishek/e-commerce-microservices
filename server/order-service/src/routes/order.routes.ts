import express from "express";
const router = express.Router();

import * as middlewares from "../middlewares/order.middlewares";
import * as ctrl from "../controllers/order.controller";

router.post("/provisional", middlewares.validate, ctrl.create_provisional_order);
router.get("/orders", middlewares.validate, ctrl.list_orders);  
router.get("/:id", middlewares.validate, ctrl.get_order);
router.post("/:id/refund", middlewares.validate, ctrl.refund_order);

router.patch("/:id/status", middlewares.validate, middlewares.isAdmin, ctrl.update_order_status);
router.get("/orders/all_orders", middlewares.validate, middlewares.isAdmin, ctrl.get_all_orders);

export default router;
