import multer from "multer";
import path from "path";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 10, 
  },
  fileFilter: (req, file, cb) => {
    console.log("📁 Upload filter - Filename:", file.originalname);
    console.log("📁 Upload filter - Mimetype:", file.mimetype);

    const allowedExtensions = /jpeg|jpg|png|gif|webp|pdf|doc|docx/;

    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedMimeTypes.includes(file.mimetype);

    console.log("📁 Extension valid:", extname);
    console.log("📁 Mimetype valid:", mimetype);

    if (mimetype && extname) {
      console.log("✅ File accepted:", file.originalname);
      return cb(null, true);
    } else if (extname) {
      console.log("⚠️ File accepted (ext only):", file.originalname);
      return cb(null, true);
    } else {
      console.log("❌ File rejected:", file.originalname);
      cb(new Error("Tipe file tidak didukung! Gunakan: JPG, PNG, GIF, PDF, DOC"));
    }
  },
});

export default upload;