import db from "../config/db.js";
import fs from "fs";

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export const createDokumen = (req, res) => {
  try {
    console.log("=== CREATE DOKUMEN REQUEST ===");
    console.log("req.mahasiswa:", req.mahasiswa);
    console.log("req.file:", req.file);
    console.log("req.body:", req.body);

    if (!req.file) {
      return res.status(400).json({ success: false, message: "Tidak ada file yang di-upload" });
    }

    if (!req.mahasiswa || !req.mahasiswa.id) {
      return res.status(401).json({ success: false, message: "Unauthorized: mahasiswa ID tidak ditemukan" });
    }

    const { judul, deskripsi, tanggal, kategori } = req.body;
    const mahasiswa_id = req.mahasiswa.id;
    const file_path = req.file.path;
    const file_name = req.file.originalname;
    const file_size = formatFileSize(req.file.size);

    console.log("=== CREATE DOKUMEN ===");
    console.log("Mahasiswa ID:", mahasiswa_id);
    console.log("Data:", { judul, deskripsi, tanggal, kategori, file_name, file_size });


    const sql = `INSERT INTO dokumen_akademik 
               (judul, deskripsi, tanggal, kategori, mahasiswa_id, file_path, file_name, file_size) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

    db.query(sql, [judul, deskripsi, tanggal, kategori, mahasiswa_id, file_path, file_name, file_size], (err, result) => {
      if (err) {
        console.error("ERROR CREATE DOKUMEN:", err);
        return res.status(500).json({ success: false, message: "Gagal menyimpan dokumen", error: err });
      }

      const responseData = {
        success: true,
        message: "Dokumen berhasil di-upload!",
        data: {
          dokumen_id: result.insertId,
          mahasiswa_id: mahasiswa_id,
          judul,
          deskripsi,
          tanggal,
          kategori,
          file_name,
          file_size,
          file_path,
          created_at: new Date().toISOString(),
          updated_at: null
        }
      };

      console.log("SUCCESS! Response:", responseData);
      res.status(201).json(responseData);
    });
  } catch (error) {
    console.error("CATCH ERROR CREATE DOKUMEN:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

export const getAllDokumen = (req, res) => {
  const mahasiswa_id = req.mahasiswa.id;

  const sql = `SELECT * FROM dokumen_akademik WHERE mahasiswa_id = ? ORDER BY tanggal DESC`;

  db.query(sql, [mahasiswa_id], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Gagal mengambil dokumen", error: err });
    }
    res.json({ success: true, data: results });
  });
};

export const getDokumenById = (req, res) => {
  const { id } = req.params;
  const mahasiswa_id = req.mahasiswa.id;

  const sql = `SELECT * FROM dokumen_akademik WHERE dokumen_id = ? AND mahasiswa_id = ?`;

  db.query(sql, [id, mahasiswa_id], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Gagal mengambil dokumen", error: err });
    }
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan" });
    }

    const dokumen = results[0];

    const attachmentSql = "SELECT * FROM dokumen_akademik_attachment WHERE dokumen_id = ? ORDER BY created_at DESC";
    db.query(attachmentSql, [id], (err, attachments) => {
      if (err) {
        console.error("Error fetching attachments:", err);
        return res.json({ success: true, data: { ...dokumen, attachments: [] } });
      }

      res.json({ success: true, data: { ...dokumen, attachments: attachments || [] } });
    });
  });
};

export const updateDokumen = (req, res) => {
  const { id } = req.params;
  const { judul, deskripsi, tanggal, kategori } = req.body;
  const mahasiswa_id = req.mahasiswa.id;

  let file_path = req.file ? req.file.path : null;
  let file_name = req.file ? req.file.originalname : null;
  let file_size = req.file ? formatFileSize(req.file.size) : null;

  const findSql = "SELECT file_path FROM dokumen_akademik WHERE dokumen_id = ? AND mahasiswa_id = ?";
  db.query(findSql, [id, mahasiswa_id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: "Gagal mengambil dokumen lama", error: err });
    }
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan atau bukan milik Anda" });
    }

    const oldFilePath = results[0].file_path;

    const updateSql = `UPDATE dokumen_akademik 
                       SET judul = ?, deskripsi = ?, tanggal = ?, kategori = ?
                       ${file_path ? ", file_path = ?, file_name = ?, file_size = ?" : ""}
                       WHERE dokumen_id = ? AND mahasiswa_id = ?`;

    const params = [judul, deskripsi, tanggal, kategori];
    if (file_path) {
      params.push(file_path, file_name, file_size);
    }
    params.push(id, mahasiswa_id);

    db.query(updateSql, params, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Gagal meng-update dokumen", error: err });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan atau bukan milik Anda" });
      }

      if (file_path && oldFilePath) {
        fs.unlink(oldFilePath, (unlinkErr) => {
          if (unlinkErr) console.error("Gagal menghapus file fisik lama:", unlinkErr);
        });
      }

      res.json({ success: true, message: "Dokumen berhasil di-update!" });
    });
  });
};

export const deleteDokumen = (req, res) => {
  const { id } = req.params;
  const mahasiswa_id = req.mahasiswa.id;

  const findSql = "SELECT file_path FROM dokumen_akademik WHERE dokumen_id = ? AND mahasiswa_id = ?";
  db.query(findSql, [id, mahasiswa_id], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Error database", error: err });
    }
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan atau bukan milik Anda" });
    }

    const filePath = results[0].file_path;

    const deleteSql = "DELETE FROM dokumen_akademik WHERE dokumen_id = ? AND mahasiswa_id = ?";
    db.query(deleteSql, [id, mahasiswa_id], (err, result) => {
      if (err) {
        return res.status(500).json({ success: false, message: "Gagal menghapus dokumen", error: err });
      }

      fs.unlink(filePath, (unlinkErr) => {
        if (unlinkErr) {
          console.error("Gagal menghapus file fisik:", unlinkErr);
          return res.json({ success: true, message: "Dokumen berhasil dihapus dari database, tapi file fisik gagal dihapus." });
        }
        res.json({ success: true, message: "Dokumen dan file berhasil dihapus!" });
      });
    });
  });
};