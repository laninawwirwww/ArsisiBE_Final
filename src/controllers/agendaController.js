import db from "../config/db.js";
import fs from "fs"; 

export const createAgenda = (req, res) => {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ message: "Invalid request body" });
  }

  const judul = req.body.judul;
  const deskripsi = req.body.deskripsi || null;
  const tanggal = req.body.tanggal;
  const waktu = req.body.waktu || null;
  const kategori = req.body.kategori || null;
 
  const prioritas = req.body.prioritas && req.body.prioritas.trim() !== ""
    ? req.body.prioritas.trim()
    : null;
  const reminder_setting = req.body.reminder_setting || null;
  const mahasiswa_id = req.mahasiswa.id;
  const file_path = req.file ? req.file.path : null; 

  console.log("=== createAgenda - REQUEST DATA ===");
  console.log("req.body keys:", Object.keys(req.body));
  console.log("req.body.prioritas (raw):", req.body.prioritas);
  console.log("req.body.prioritas type:", typeof req.body.prioritas);
  console.log("req.body.prioritas === undefined:", req.body.prioritas === undefined);
  console.log("req.body.prioritas === null:", req.body.prioritas === null);
  console.log("req.body.prioritas === '':", req.body.prioritas === '');
  console.log("Data extracted:");
  console.log("  - Judul:", judul);
  console.log("  - Deskripsi:", deskripsi);
  console.log("  - Tanggal:", tanggal);
  console.log("  - Waktu:", waktu);
  console.log("  - Kategori:", kategori);
  console.log("  - Prioritas (final):", prioritas);
  console.log("  - Prioritas type:", typeof prioritas);
  console.log("  - Prioritas length:", prioritas ? prioritas.length : "null/undefined");
  console.log("  - Reminder:", reminder_setting);
  console.log("  - Mahasiswa ID:", mahasiswa_id);
  console.log("  - File path:", file_path);
  console.log("===================================");

  if (!judul || !tanggal) {
    if (req.file) {
      fs.unlink(req.file.path, () => { });
    }
    return res.status(400).json({ message: "Judul dan tanggal wajib diisi" });
  }

  const sql = "INSERT INTO agenda (judul, deskripsi, tanggal, waktu, kategori, prioritas, reminder_setting, file_path, mahasiswa_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

  db.query(sql, [judul, deskripsi, tanggal, waktu, kategori, prioritas, reminder_setting, file_path, mahasiswa_id], (err, result) => {
    if (err) {
      console.error("Database error:", err);

      if (req.file) {
        fs.unlink(req.file.path, () => { });
      }
      return res.status(500).json({ message: "Gagal membuat agenda", error: err });
    }
    console.log("createAgenda - Agenda berhasil dibuat dengan ID:", result.insertId);
    res.status(201).json({ message: "Agenda berhasil dibuat!" });
  });
};

export const getAllAgenda = (req, res) => {
  const mahasiswa_id = req.mahasiswa.id;

  console.log("getAllAgenda - Mahasiswa ID dari token:", mahasiswa_id);
  console.log("getAllAgenda - Request dari user:", req.mahasiswa);


  const sql = "SELECT * FROM agenda WHERE mahasiswa_id = ? ORDER BY tanggal DESC, waktu DESC";

  db.query(sql, [mahasiswa_id], (err, results) => {
    if (err) {
      console.error("Database error in getAllAgenda:", err);
      return res.status(500).json({ message: "Gagal mengambil agenda", error: err });
    }

    const formattedResults = results.map(agenda => {
      let formattedTanggal = agenda.tanggal;

      if (agenda.tanggal instanceof Date) {
        const year = agenda.tanggal.getFullYear();
        const month = String(agenda.tanggal.getMonth() + 1).padStart(2, '0');
        const day = String(agenda.tanggal.getDate()).padStart(2, '0');
        formattedTanggal = `${year}-${month}-${day}`;
        console.log(`Formatted date (LOCAL): ${agenda.tanggal.toISOString()} -> ${formattedTanggal}`);
      } else if (typeof agenda.tanggal === 'string' && agenda.tanggal.includes('T')) {
        formattedTanggal = agenda.tanggal.split('T')[0];
        console.log(`Trimmed ISO date: ${agenda.tanggal} -> ${formattedTanggal}`);
      }

      return {
        ...agenda,
        tanggal: formattedTanggal
      };
    });

    formattedResults.forEach(agenda => {
      console.log(`Agenda ID ${agenda.agenda_id}: file_path = '${agenda.file_path}'`);
    });

    console.log(`getAllAgenda - Found ${formattedResults.length} agendas for mahasiswa_id: ${mahasiswa_id}`);
    res.json(formattedResults);
  });
};

export const updateAgenda = (req, res) => {
  const { id } = req.params;
  const { judul, deskripsi, tanggal, waktu, kategori, prioritas, reminder_setting } = req.body;
  const mahasiswa_id = req.mahasiswa.id;
  let new_file_path = req.file ? req.file.path : null; 

  
  const findSql = "SELECT file_path FROM agenda WHERE agenda_id = ? AND mahasiswa_id = ?";
  db.query(findSql, [id, mahasiswa_id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Gagal mengambil data agenda lama", error: err });
    }
    if (results.length === 0) {
      if (req.file) {
        fs.unlink(req.file.path, () => { }); 
      }
      return res.status(404).json({ message: "Agenda tidak ditemukan atau bukan milik Anda" });
    }

    const oldFilePath = results[0].file_path;

  
    const updateSql = `UPDATE agenda 
                       SET judul = ?, deskripsi = ?, tanggal = ?, waktu = ?, 
                           kategori = ?, prioritas = ?, reminder_setting = ?
                       ${new_file_path ? ", file_path = ?" : ""}
                       WHERE agenda_id = ? AND mahasiswa_id = ?`;

    const params = [judul, deskripsi, tanggal, waktu, kategori, prioritas, reminder_setting || null];
    if (new_file_path) {
      params.push(new_file_path);
    }
    params.push(id, mahasiswa_id);

    db.query(updateSql, params, (err, result) => {
      if (err) {
        if (req.file) {
          fs.unlink(req.file.path, () => { }); 
        }
        return res.status(500).json({ message: "Gagal meng-update agenda", error: err });
      }

      
      if (new_file_path && oldFilePath) {
        fs.unlink(oldFilePath, (unlinkErr) => {
          if (unlinkErr) {
            console.error("Gagal menghapus file fisik lama:", unlinkErr);
          }
        });
      }
      res.json({ message: "Agenda berhasil di-update!" });
    });
  });
};

export const deleteAgenda = (req, res) => {
  const { id } = req.params;
  const mahasiswa_id = req.mahasiswa.id;

  const findSql = "SELECT file_path FROM agenda WHERE agenda_id = ? AND mahasiswa_id = ?";
  db.query(findSql, [id, mahasiswa_id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Error database", error: err });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "Agenda tidak ditemukan atau bukan milik Anda" });
    }

    const filePath = results[0].file_path;

    const deleteSql = "DELETE FROM agenda WHERE agenda_id = ? AND mahasiswa_id = ?";
    db.query(deleteSql, [id, mahasiswa_id], (err, result) => {
      if (err) {
        return res.status(500).json({ message: "Gagal menghapus agenda", error: err });
      }

      if (filePath) {
        fs.unlink(filePath, (unlinkErr) => {
          if (unlinkErr) {
            console.error("Gagal menghapus file fisik:", unlinkErr);
            return res.json({ message: "Agenda berhasil dihapus dari database, tapi file fisik gagal dihapus." });
          }
          res.json({ message: "Agenda dan file berhasil dihapus!" });
        });
      } else {
        res.json({ message: "Agenda berhasil dihapus!" });
      }
    });
  });
};