import express from "express";
const router = express.Router();

import * as controllers from "../controllers/address.controller";
import * as middlewares from "../middlewares/address.middlewares";

router.get("/", middlewares.validate, controllers.get_addresses);
router.post("/", middlewares.validate, controllers.new_address);
router.put("/", middlewares.validate, controllers.update_address);
router.delete("/", middlewares.validate, controllers.delete_address);

export default router;
