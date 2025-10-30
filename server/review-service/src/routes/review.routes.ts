import express from "express";
const router = express.Router();

import * as controllers from "../controllers/review.controller";
import * as middlewares from "../middlewares/review.middlewares";
import { upload } from "../middlewares/upload";

router.post("/", middlewares.validate, upload.array("images", 5), controllers.create_review);
router.get("/list_reviews/:productId", middlewares.validate, controllers.list_reviews);
router.get("/user_reviews", middlewares.validate, controllers.get_user_reviews);
router.delete("/:id", middlewares.validate, controllers.delete_review);
router.patch("/helpful/:id", middlewares.validate, controllers.vote_review_helpful);

export default router;
