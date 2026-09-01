import { uploadProductMedia } from "../middleware/multer.js";
import express from "express";
import { createProduct } from "../controllers/productController.js";

const router = express.Router();

router.post("/", uploadProductMedia.array("media", 20), createProduct);

export default router;
