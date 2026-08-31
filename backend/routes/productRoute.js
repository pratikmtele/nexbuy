import upload from "../middleware/multer.js";
import express from "express";
import { createProduct } from "../controllers/productController.js";

const router = express.Router();

router.post("/image", upload.single("image"), createProduct);

export default router;
