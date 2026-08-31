import express from "express";
import upload from "../middleware/multer.js";
import {
  createCategory,
  updateCategory,
} from "../controllers/categoryController.js";

const router = express.Router();

router.post("/", upload.single("image"), createCategory);
router.patch("/:id", upload.single("image"), updateCategory);

export default router;
