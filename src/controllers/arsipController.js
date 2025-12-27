import db from "../config/db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const getArsipById = (req, res) => {
  try {
    if (!req.mahasiswa || !req.mahasiswa.id) {
      return res.status(401).json({ 
        success: false, 
        message: "Auth required - login ulang" 
      });
    }
    
    const { id } = req.params;
    const mahasiswa_id = req.mahasiswa.id;
    
    const sql = `
      SELECT arsip_id, mahasiswa_id, kategori, judul, deskripsi, tanggal, file_path, created_at
      FROM arsip
      WHERE arsip_id = ? AND mahasiswa_id = ?
    `;
    
    db.query(sql, [id, mahasiswa_id], (err, results) => {
      if (err) {
        console.error("DB error getArsipById:", err);
        return res.status(500).json({ 
          success: false, 
          message: "Error database" 
        });
      }
      
      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Arsip tidak ditemukan"
        });
      }
      
      res.json({
        success: true,
        data: results[0],
        message: "Berhasil mengambil arsip"
      });
    });
  } catch (error) {
    console.error("getArsipById error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error" 
    });
  }
};

export const getAllArsip = (req, res) => {
  try {
    if (!req.mahasiswa || !req.mahasiswa.id) {
      console.error('❌ NO MAHASISWA ID - login ulang');
      return res.status(401).json({ 
        success: false, 
        message: "Auth required - login ulang" 
      });
    }
    
    const mahasiswa_id = req.mahasiswa.id;  
    console.log('📁 getAllArsip - mahasiswa_id:', mahasiswa_id);

    const sql = `
      SELECT arsip_id, mahasiswa_id, kategori, judul, deskripsi, tanggal, file_path, created_at
      FROM arsip
      WHERE mahasiswa_id = ?
      ORDER BY tanggal DESC
    `;

    db.query(sql, [mahasiswa_id], (err, results) => {
      if (err) {
        console.error("DB error getAllArsip:", err);
        console.error("DB error code:", err.code);
        console.error("DB error message:", err.message);
        
        if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ETIMEDOUT') {
          console.warn("⚠️ Database tidak terhubung, mengembalikan empty list");
          return res.json({
            success: true,
            data: [],
            message: "Database tidak terhubung. Data kosong.",
          });
        }
        
        console.warn("⚠️ Database error, mengembalikan empty list");
        return res.json({
          success: true,
          data: [],
          message: "Gagal mengambil arsip dari database. Data kosong.",
        });
      }

      res.json({
        success: true,
        data: results || [],
        message: "Berhasil mengambil arsip",
      });
    });
  } catch (error) {
    console.error("getAllArsip error:", error);
    return res.json({
      success: true,
      data: [],
      message: "Server error. Data kosong.",
    });
  }
};

export const createArsip = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Tidak ada file yang di-upload" });
    }

    if (!req.mahasiswa || !req.mahasiswa.id) {
      return res.status(401).json({ success: false, message: "Auth required" });
    }

    const { judul, deskripsi, tanggal, kategori } = req.body;
    const mahasiswa_id = req.mahasiswa.id;

    const file_path = req.file.path.startsWith("/") 
      ? req.file.path 
      : `/${req.file.path}`;

    const sql = `
      INSERT INTO arsip (judul, deskripsi, tanggal, kategori, mahasiswa_id, file_path)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [judul, deskripsi, tanggal, kategori, mahasiswa_id, file_path], (err, result) => {
      if (err) {
        console.error("DB error createArsip:", err);
        return res.status(500).json({ success: false, message: "Gagal menyimpan arsip" });
      }

      res.status(201).json({
        success: true,
        message: "Arsip berhasil di-upload!",
        data: { arsip_id: result.insertId }
      });
    });
  } catch (error) {
    console.error("createArsip error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updateArsip = (req, res) => {
  try {
    if (!req.mahasiswa || !req.mahasiswa.id) {
      return res.status(401).json({ success: false, message: "Auth required" });
    }

    const { id } = req.params;
    const { judul, deskripsi, tanggal, kategori } = req.body;
    const mahasiswa_id = req.mahasiswa.id;

    const findSql = "SELECT file_path FROM arsip WHERE arsip_id = ? AND mahasiswa_id = ?";
    db.query(findSql, [id, mahasiswa_id], (err, results) => {
      if (err) {
        console.error("DB error updateArsip - find:", err);
        return res.status(500).json({ success: false, message: "Error database" });
      }
      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Arsip tidak ditemukan atau bukan milik Anda"
        });
      }

      const oldFilePath = results[0].file_path || '';
      const newFilePath = req.file ? `/uploads/${req.file.filename}` : (oldFilePath || '');

      const updateSql = `
        UPDATE arsip 
        SET judul = ?, deskripsi = ?, tanggal = ?, kategori = ?, file_path = ?
        WHERE arsip_id = ? AND mahasiswa_id = ?
      `;

      db.query(updateSql, [judul, deskripsi, tanggal, kategori, newFilePath, id, mahasiswa_id], (err, result) => {
        if (err) {
          console.error("DB error updateArsip - update:", err);
          if (req.file) {
            fs.unlink(req.file.path, () => { });
          }
          return res.status(500).json({ success: false, message: "Gagal meng-update arsip" });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            success: false,
            message: "Arsip tidak ditemukan atau bukan milik Anda"
          });
        }

        if (req.file && oldFilePath && oldFilePath !== newFilePath) {
          const oldFileName = path.basename(oldFilePath);
          const oldPhysicalPath = path.join(__dirname, "..", "uploads", oldFileName);
          
          fs.unlink(oldPhysicalPath, (unlinkErr) => {
            if (unlinkErr) {
              console.error("Gagal menghapus file fisik lama:", unlinkErr);
            }
          });
        }

        res.json({
          success: true,
          message: "Arsip berhasil di-update!",
        });
      });
    });
  } catch (error) {
    console.error("updateArsip error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const deleteArsip = (req, res) => {
  try {
    if (!req.mahasiswa || !req.mahasiswa.id) {
      return res.status(401).json({ success: false, message: "Auth required" });
    }

    const { id } = req.params;
    const mahasiswa_id = req.mahasiswa.id;

    const findSql = "SELECT file_path FROM arsip WHERE arsip_id = ? AND mahasiswa_id = ?";
    db.query(findSql, [id, mahasiswa_id], (err, results) => {
      if (err) {
        console.error("DB error deleteArsip - find:", err);
        return res.status(500).json({ success: false, message: "Error database" });
      }
      if (results.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Arsip tidak ditemukan atau bukan milik Anda"
        });
      }

      const filePath = results[0].file_path;

      const deleteSql = "DELETE FROM arsip WHERE arsip_id = ? AND mahasiswa_id = ?";
      db.query(deleteSql, [id, mahasiswa_id], (err, result) => {
        if (err) {
          console.error("DB error deleteArsip - delete:", err);
          return res.status(500).json({ success: false, message: "Gagal menghapus arsip" });
        }

        if (filePath) {
          const fileName = path.basename(filePath); 
          const physicalPath = path.join(__dirname, "..", "uploads", fileName);
          
          fs.unlink(physicalPath, (unlinkErr) => {
            if (unlinkErr) {
              console.error("Gagal menghapus file fisik:", unlinkErr);
              return res.json({
                success: true,
                message: "Arsip berhasil dihapus dari database, tapi file fisik gagal dihapus."
              });
            }
            res.json({
              success: true,
              message: "Arsip dan file berhasil dihapus!"
            });
          });
        } else {
          res.json({
            success: true,
            message: "Arsip berhasil dihapus!"
          });
        }
      });
    });
  } catch (error) {
    console.error("deleteArsip error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
