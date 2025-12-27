import express from "express";
import {
  createDokumen,
  getAllDokumen,
  getDokumenById, 
  updateDokumen,
  deleteDokumen
} from "../controllers/dokumenController.js";
import {
  uploadAttachments,
  getAttachments,
  deleteAttachment
} from "../controllers/attachmentController.js"; 
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, upload.single("file"), createDokumen);
router.get("/", authMiddleware, getAllDokumen);
router.get("/:id", authMiddleware, getDokumenById);  
router.put("/:id", authMiddleware, upload.single("file"), updateDokumen);
router.delete("/:id", authMiddleware, deleteDokumen);

router.post("/:id/attachments", authMiddleware, upload.array("attachments", 5), uploadAttachments);
router.get("/:id/attachments", authMiddleware, getAttachments);
router.delete("/attachments/:attachmentId", authMiddleware, deleteAttachment);

export default router;