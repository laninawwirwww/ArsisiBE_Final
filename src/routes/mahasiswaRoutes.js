import express from "express";
import { getMahasiswa, updateMahasiswa } from "../controllers/mahasiswaController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/profil", authMiddleware, getMahasiswa);
router.put("/profil", authMiddleware, upload.single("file"), updateMahasiswa);

export default router;