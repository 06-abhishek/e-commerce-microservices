import express from "express";
const router = express.Router();

import * as middlewares from "../middlewares/products.middlewares";
import * as admin_ctrl from "../controllers/admin.controller";
import * as user_ctrl from "../controllers/products.controller";
import { upload } from "../middlewares/upload";

/* -------------------- ADMIN ROUTES -------------------- */
router.use("/admin", middlewares.validate, middlewares.isAdmin);

router.post("/admin/", upload.array("images", 5), admin_ctrl.create_product);
router.get("/admin/", admin_ctrl.get_all_products);
router.put("/admin/:id", upload.array("images", 5), admin_ctrl.update_product);
router.patch("/admin/:id/inventory", admin_ctrl.update_inventory);
router.delete("/admin/:id", admin_ctrl.delete_product);
// router.get("/admin/:id", admin_ctrl.get_product_by_id);

/* -------------------- PUBLIC ROUTES -------------------- */
router.get("/search", user_ctrl.search_products);
router.get("/recommendations", user_ctrl.get_home_recommendations);
router.get("/:id", user_ctrl.get_product_by_id);

export default router;
