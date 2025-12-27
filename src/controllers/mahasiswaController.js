import db from "../config/db.js";
import fs from "fs";

export const getMahasiswa = (req, res) => {
  try {
    const mahasiswa_id = req.mahasiswa?.id || req.mahasiswa?.mahasiswa_id;

    if (!mahasiswa_id) {
      console.error("❌ getMahasiswa: No mahasiswa ID in request");
      return res.status(401).json({
        success: false,
        message: "Auth required - login ulang"
      });
    }

    console.log("📱 getMahasiswa - ID:", mahasiswa_id);

    const sql = "SELECT mahasiswa_id, nim, nama, email, angkatan, foto_profil FROM mahasiswa WHERE mahasiswa_id = ?";

    db.query(sql, [mahasiswa_id], (err, results) => {
      if (err) {
        console.error("❌ getMahasiswa DB error:", err);
        return res.status(500).json({
          success: false,
          message: "Error fetching profile",
          error: err.message
        });
      }
      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Profile not found"
        });
      }
      console.log("✅ getMahasiswa - Found:", results[0].nama);
      res.json(results[0]);
    });
  } catch (error) {
    console.error("❌ getMahasiswa exception:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server"
    });
  }
};

export const updateMahasiswa = (req, res) => {
  try {
    console.log("=================================");
    console.log("📱 UPDATE MAHASISWA - REQUEST RECEIVED");
    console.log("📱 Request body:", JSON.stringify(req.body, null, 2));
    console.log("📱 Request file:", req.file ? req.file.filename : "No file");

    const mahasiswa_id = req.mahasiswa?.id || req.mahasiswa?.mahasiswa_id;

    if (!mahasiswa_id) {
      console.error("❌ updateMahasiswa: No mahasiswa ID");
      return res.status(401).json({
        success: false,
        message: "Auth required - login ulang"
      });
    }

    console.log("📱 Mahasiswa ID:", mahasiswa_id);

    const { nama, angkatan } = req.body;
    let new_foto_path = req.file ? req.file.path.replace(/\\/g, '/') : null;

    console.log("📱 Nama:", nama);
    console.log("📱 Angkatan:", angkatan);
    console.log("📱 New foto path:", new_foto_path);

    const findSql = "SELECT nama, angkatan, foto_profil FROM mahasiswa WHERE mahasiswa_id = ?";
    db.query(findSql, [mahasiswa_id], (err, results) => {
      if (err) {
        console.error("❌ Error fetching old data:", err);
        return res.status(500).json({
          success: false,
          message: "Gagal mengambil data lama",
          error: err.message
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User tidak ditemukan"
        });
      }

      const oldData = results[0];
      const oldFotoPath = oldData.foto_profil;

      const finalNama = nama || oldData.nama;
      const finalAngkatan = angkatan || oldData.angkatan;

      let updateSql, params;

      if (new_foto_path) {
        updateSql = `UPDATE mahasiswa SET nama = ?, angkatan = ?, foto_profil = ? WHERE mahasiswa_id = ?`;
        params = [finalNama, finalAngkatan, new_foto_path, mahasiswa_id];
      } else {
        updateSql = `UPDATE mahasiswa SET nama = ?, angkatan = ? WHERE mahasiswa_id = ?`;
        params = [finalNama, finalAngkatan, mahasiswa_id];
      }

      console.log("📱 Update SQL:", updateSql);
      console.log("📱 Params:", params);

      db.query(updateSql, params, (err, result) => {
        if (err) {
          console.error("❌ Error updating profile:", err);
          return res.status(500).json({
            success: false,
            message: "Gagal meng-update profile",
            error: err.message
          });
        }
        
        if (new_foto_path && oldFotoPath) {
          fs.unlink(oldFotoPath, (unlinkErr) => {
            if (unlinkErr) console.error("⚠️ Gagal hapus foto lama:", unlinkErr.message);
          });
        }

        console.log("✅ Profile berhasil di-update!");
        console.log("=================================");
        res.json({
          success: true,
          message: "Profile berhasil di-update!"
        });
      });
    });
  } catch (error) {
    console.error("❌ updateMahasiswa exception:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server"
    });
  }
};