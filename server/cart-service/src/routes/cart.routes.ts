import express from "express";
const router = express.Router();

import * as middlewares from "../middlewares/cart.middlewares";
import * as cart_ctrl from "../controllers/cart.controller";

router.get("/", middlewares.validate, cart_ctrl.get_item_from_cart);
router.post("/", middlewares.validate, cart_ctrl.add_item_to_cart);
router.patch("/:productId", middlewares.validate, cart_ctrl.update_item_qty);
router.delete("/:productId", middlewares.validate, cart_ctrl.remove_item_from_cart);
router.delete("/", middlewares.validate, cart_ctrl.clear_cart);

export default router;
