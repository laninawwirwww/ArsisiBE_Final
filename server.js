import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mysql from "mysql2/promise";
import path from "path";
import { fileURLToPath } from "url";

import MahasiswaRoutes from "./src/routes/mahasiswaRoutes.js";
import DokumenRoutes from "./src/routes/dokumenRoutes.js";
import AgendaRoutes from "./src/routes/agendaRoutes.js";
import ArsipRoutes from "./src/routes/arsipRoutes.js";
import TugasRoutes from "./src/routes/tugasRoutes.js";
import MataKuliahRoutes from "./src/routes/mataKuliahRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "ar_si_si";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`🌍 INCOMING REQUEST: ${req.method} ${req.url}`);
  next();
});

app.use((req, res, next) => {
  if (req.url.startsWith('/api')) {
    const oldUrl = req.url;
    req.url = req.url.substring(4); 
    console.log(`🔄 REWRITE URL: ${oldUrl} ➡️ ${req.url}`);
  }
  next();
});

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "arsisi",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

pool
  .getConnection()
  .then((conn) => {
    console.log("✅ Database connected successfully");
    conn.release();
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err.message);
    console.error("⚠️ Server akan tetap berjalan, tapi operasi database akan gagal");
    console.error("💡 SOLUSI: Start MySQL server (XAMPP Control Panel atau Services)");
  });

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token)
    return res
      .status(401)
      .json({ success: false, message: "Token tidak ditemukan" });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err)
      return res
        .status(403)
        .json({ success: false, message: "Token tidak valid" });
    req.user = user;
    req.mahasiswa = user;
    next();
  });
};


app.post("/auth/register", async (req, res) => {
  try {
    console.log("📱 REGISTER:", req.body);

    const { nim, nama, email, password, angkatan } = req.body; 

    if (!nim || !nama || !email || !password || !angkatan) {
      return res
        .status(400)
        .json({ success: false, message: "Semua field harus diisi" });
    }

    const [existing] = await pool.query(
      "SELECT mahasiswa_id FROM mahasiswa WHERE nim = ?",
      [nim]
    );
    if (existing.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "NIM sudah terdaftar" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO mahasiswa (nim, nama, email, password_hash, angkatan, foto_profil) VALUES (?, ?, ?, ?, ?, ?)",
      [nim, nama, email, hashedPassword, angkatan, null] 
    );

    const token = jwt.sign(
      { mahasiswa_id: result.insertId, nim, nama },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      success: true,
      message: "Registrasi berhasil",
      token,
      data: { mahasiswa_id: result.insertId, nim, nama, email, angkatan },
    });
  } catch (error) {
    console.error("💥 REGISTER ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});


app.post("/auth/login", async (req, res) => {
  try {
    console.log("🔐 LOGIN REQUEST:", req.body);

    const { nim, password } = req.body;
    if (!nim || !password) {
      console.log("❌ LOGIN: NIM atau password kosong");
      return res
        .status(400)
        .json({ success: false, message: "NIM dan password harus diisi" });
    }

    console.log("🔍 QUERY DATABASE untuk NIM:", nim);
    const [users] = await pool.query(
      "SELECT mahasiswa_id, nim, nama, email, angkatan, password_hash FROM mahasiswa WHERE nim = ?",
      [nim]
    );

    console.log("📊 USER DITEMUKAN:", users.length > 0 ? "YA" : "TIDAK");
    console.log("👤 USER DATA:", users[0] || "TIDAK ADA");

    if (users.length === 0) {
      console.log("❌ NIM TIDAK DITEMUKAN:", nim);
      return res
        .status(401)
        .json({ success: false, message: "NIM atau password salah" });
    }

    const user = users[0];
    console.log("🔐 CHECK PASSWORD: plain='", password.substring(0, 3) + "...'");
    console.log("🔐 HASH DB:     '", user.password_hash.substring(0, 20) + "...'");

    const validPassword = await bcrypt.compare(password, user.password_hash);
    console.log("✅ PASSWORD BENAR?", validPassword);

    if (!validPassword) {
      console.log("❌ PASSWORD SALAH untuk NIM:", nim);
      return res
        .status(401)
        .json({ success: false, message: "NIM atau password salah" });
    }

    const token = jwt.sign(
      {
        mahasiswa_id: user.mahasiswa_id,
        nim: user.nim,
        nama: user.nama,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    console.log("✅ LOGIN SUKSES:", user.nim);
    res.json({
      success: true,
      message: "Login berhasil",
      token,
      data: {
        id: user.mahasiswa_id,  
        nim: user.nim,
        nama: user.nama,
        email: user.email,
        angkatan: user.angkatan,
      },
    });

  } catch (error) {
    console.error("💥 LOGIN ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get("/auth/profile", authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      "SELECT mahasiswa_id, nim, nama, email, angkatan, foto_profil FROM mahasiswa WHERE mahasiswa_id = ?",
      [req.user.mahasiswa_id]
    );
    if (users.length === 0)
      return res
        .status(404)
        .json({ success: false, message: "User tidak ditemukan" });

    res.json({ success: true, data: users[0] });
  } catch (error) {
    console.error("Profile error:", error);
    res
      .status(500)
      .json({ success: false, message: "Terjadi kesalahan pada server" });
  }
});

app.use("/mahasiswa", MahasiswaRoutes);
app.use("/dokumen", DokumenRoutes);
app.use("/agenda", AgendaRoutes);
app.use("/arsip", ArsipRoutes);
app.use("/tugas", TugasRoutes);
app.use("/mata-kuliah", MataKuliahRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "ArsiSI API is running" });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Endpoint tidak ditemukan" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Terjadi kesalahan pada server" });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 API endpoint: http://localhost:${PORT}/`);
});
