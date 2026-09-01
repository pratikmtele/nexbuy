import express from "express";
import { upload } from "../middleware/multer.js";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getAllCategories,
  getCategory,
  getActiveCategories,
} from "../controllers/categoryController.js";

const router = express.Router();

router.get("/", getAllCategories);
router.get("/:id", getCategory);
router.get("/active", getActiveCategories);
router.post("/", upload.single("image"), createCategory);
router.patch("/:id", upload.single("image"), updateCategory);
router.delete("/:id", deleteCategory);

export default router;
