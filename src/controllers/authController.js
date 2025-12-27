import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  try {
    const { nama, email, password, nim } = req.body; 

    const checkSql = "SELECT * FROM mahasiswa WHERE email = ? OR nim = ?";
    db.query(checkSql, [email, nim], async (err, results) => {
      if (err) {
        return res.status(500).json({ message: "Database error", error: err });
      }
      if (results.length > 0) {
        return res.status(400).json({ message: "Email atau NIM sudah terdaftar" });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const insertSql = "INSERT INTO mahasiswa (nama, email, password_hash, nim) VALUES (?, ?, ?, ?)";
      db.query(insertSql, [nama, email, hashedPassword, nim], (err, result) => {
        if (err) {
          return res.status(500).json({ message: "Gagal mendaftar", error: err });
        }
        res.status(201).json({ message: "Registrasi berhasil!" });
      });
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const login = (req, res) => {
  try {
    const { nim, password } = req.body; 

    if (!nim || !password) {
      return res.status(400).json({ 
        success: false,
        message: "NIM dan password harus diisi" 
      });
    }

    const sql = "SELECT mahasiswa_id, nim, nama, email, angkatan, password_hash FROM mahasiswa WHERE nim = ?";
    db.query(sql, [nim], async (err, results) => {
      if (err) {
        console.error("DB error login:", err);
        return res.status(500).json({ 
          success: false,
          message: "Database error", 
          error: err 
        });
      }
      
      if (results.length === 0) {
        return res.status(401).json({ 
          success: false,
          message: "NIM atau password salah" 
        });
      }

      const user = results[0];

      const isMatch = await bcrypt.compare(password, user.password_hash);

      if (!isMatch) {
        return res.status(401).json({ 
          success: false,
          message: "NIM atau password salah" 
        });
      }

      const payload = {
        mahasiswa: {
          id: user.mahasiswa_id, 
          email: user.email,
          nama: user.nama
        },
      };

      const JWT_SECRET = process.env.JWT_SECRET || "ar_si_si";
      jwt.sign(
        payload,
        JWT_SECRET,
        { expiresIn: "7d" },
        (err, token) => {
          if (err) {
            console.error("JWT error:", err);
            return res.status(500).json({ 
              success: false,
              message: "Error generating token" 
            });
          }
          
          res.json({
            success: true,
            message: "Login berhasil",
            token: token,
            data: {
              id: user.mahasiswa_id,
              nim: user.nim,
              nama: user.nama,
              email: user.email,
              angkatan: user.angkatan,
            },
          });
        }
      );
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error", 
      error: error.message 
    });
  }
};