import db from "../config/db.js";

const getTipetugasId = (tipe_tugas) => {
  const mapping = {
    "Individu": 1,
    "Kelompok": 2,
    "individu": 1,
    "kelompok": 2,
    "INDIVIDU": 1,
    "KELOMPOK": 2
  };
  return mapping[tipe_tugas] || 1; 
};

export const createTugas = (req, res) => {
  try {
    console.log('📝 CREATE TUGAS - REQUEST RECEIVED');
    console.log('📝 Request body:', JSON.stringify(req.body, null, 2));
    console.log('📝 Mahasiswa ID:', req.mahasiswa?.id || req.mahasiswa?.mahasiswa_id);

    console.log('📝 Fields received:');
    console.log('  - judul:', req.body.judul);
    console.log('  - deskripsi:', req.body.deskripsi);
    console.log('  - link_tugas:', req.body.link_tugas);
    console.log('  - linkTugas:', req.body.linkTugas);  
    console.log('  - visibility:', req.body.visibility);
    console.log('  - matakuliah_id:', req.body.matakuliah_id);
    console.log('  - matakuliahId:', req.body.matakuliahId);  
    console.log('  - tipe_tugas:', req.body.tipe_tugas);
    console.log('  - tipeTugas:', req.body.tipeTugas);  

    const judul = req.body.judul;
    const deskripsi = req.body.deskripsi;
    const link_tugas = req.body.link_tugas || req.body.linkTugas;
    const visibility = req.body.visibility;
    const matakuliah_id = req.body.matakuliah_id || req.body.matakuliahId;
    const tipe_tugas = req.body.tipe_tugas || req.body.tipeTugas;
    const mahasiswa_id = req.mahasiswa?.id || req.mahasiswa?.mahasiswa_id;

    if (!judul || !matakuliah_id) {
      return res.status(400).json({
        success: false,
        message: "Judul dan Mata Kuliah wajib diisi"
      });
    }

    const finalTipeTugas = tipe_tugas || "Individu";
    console.log('📝 Final tipe_tugas to save:', finalTipeTugas);

    const sql = `
      INSERT INTO tugas 
      (judul, deskripsi, link_tugas, visibility, matakuliah_id, tipe_tugas, mahasiswa_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      judul,
      deskripsi || null,
      link_tugas || null,
      visibility || 'Private',
      matakuliah_id,
      finalTipeTugas,
      mahasiswa_id
    ];

    console.log('📝 SQL:', sql);
    console.log('📝 Params:', params);

    db.query(sql, params, (err, result) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          message: "Gagal menyimpan tugas",
          error: err.message
        });
      }

      console.log('✅ Tugas berhasil disimpan! ID:', result.insertId);
      res.status(201).json({
        success: true,
        message: "Tugas berhasil disimpan!",
        id: result.insertId
      });
    });
  } catch (error) {
    console.error('❌ CREATE TUGAS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

export const getAllTugasSaya = (req, res) => {
  try {
    console.log('=================================');
    console.log('📚 GET ALL TUGAS SAYA - REQUEST RECEIVED');
    console.log('📚 Mahasiswa ID:', req.mahasiswa?.id);

    if (!req.mahasiswa || !req.mahasiswa.id) {
      console.error('❌ No mahasiswa ID');
      return res.status(401).json({
        success: false,
        message: "Auth required"
      });
    }

    const mahasiswa_id = req.mahasiswa.id;

    const sql = `
      SELECT 
        t.tugas_id,
        t.judul,
        t.deskripsi,
        t.link_tugas,
        t.visibility,
        t.matakuliah_id,
        t.mahasiswa_id,
        t.created_at,
        t.tipe_tugas,
        mk.nama_matakuliah,
        mk.kode_matakuliah
      FROM tugas t
      LEFT JOIN mata_kuliah mk ON t.matakuliah_id = mk.matakuliah_id
      WHERE t.mahasiswa_id = ?
      ORDER BY t.created_at DESC
    `;

    console.log('📚 SQL Query:', sql);
    console.log('📚 SQL Params:', [mahasiswa_id]);

    db.query(sql, [mahasiswa_id], (err, results) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          message: "Gagal mengambil tugas",
          error: err.message
        });
      }

      console.log('✅ Found', results.length, 'tugas');
      if (results.length > 0) {
        console.log('📚 First result:', JSON.stringify(results[0], null, 2));
      } else {
        console.warn('⚠️ No tugas found for mahasiswa_id:', mahasiswa_id);
      }

      console.log('📚 Sending response with', results.length, 'items');
      console.log('=================================');
      res.json(results);
    });
  } catch (error) {
    console.error('❌ getAllTugasSaya error:', error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

export const getPublicTugas = (req, res) => {
  try {
    console.log('=================================');
    console.log('📚 GET PUBLIC TUGAS - REQUEST RECEIVED');

    const sql = `
      SELECT 
        t.tugas_id,
        t.judul,
        t.deskripsi,
        t.link_tugas,
        t.visibility,
        t.matakuliah_id,
        t.mahasiswa_id,
        t.created_at,
        t.tipe_tugas,
        mk.nama_matakuliah,
        mk.kode_matakuliah,
        m.nama AS nama
      FROM tugas t
      LEFT JOIN mata_kuliah mk ON t.matakuliah_id = mk.matakuliah_id
      LEFT JOIN mahasiswa m ON t.mahasiswa_id = m.mahasiswa_id
      WHERE t.visibility = 'Publik' OR t.visibility = 'public'
      ORDER BY t.created_at DESC
    `;

    console.log('📚 SQL Query:', sql);

    db.query(sql, (err, results) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          message: "Gagal mengambil tugas publik",
          error: err.message
        });
      }

      console.log('✅ Found', results.length, 'public tugas');
      console.log('📚 Sending response with', results.length, 'items');
      console.log('=================================');
      res.json(results);
    });
  } catch (error) {
    console.error('❌ getPublicTugas error:', error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

export const updateTugas = (req, res) => {
  try {
    console.log('=================================');
    console.log('📝 UPDATE TUGAS - REQUEST RECEIVED');
    console.log('📝 Tugas ID:', req.params.id);
    console.log('📝 Request body:', JSON.stringify(req.body, null, 2));

    const { id } = req.params;
    const { judul, deskripsi, link_tugas, visibility, matakuliah_id } = req.body;
    const mahasiswa_id = req.mahasiswa.id;

    const sql = `UPDATE tugas 
                 SET judul = ?, deskripsi = ?, link_tugas = ?, visibility = ?, 
                     matakuliah_id = ? 
                 WHERE tugas_id = ? AND mahasiswa_id = ?`;

    db.query(sql, [judul, deskripsi || null, link_tugas || null, visibility || 'Private', matakuliah_id, id, mahasiswa_id], (err, result) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          message: "Gagal meng-update tugas",
          error: err.message
        });
      }
      if (result.affectedRows === 0) {
        console.warn('⚠️ No rows affected - tugas tidak ditemukan atau bukan milik user');
        return res.status(404).json({
          success: false,
          message: "Tugas tidak ditemukan atau bukan milik Anda"
        });
      }
      console.log('✅ Tugas berhasil di-update!');
      console.log('=================================');
      res.json({
        success: true,
        message: "Tugas berhasil di-update!"
      });
    });
  } catch (error) {
    console.error('❌ UPDATE TUGAS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

export const deleteTugas = (req, res) => {
  const { id } = req.params;
  const mahasiswa_id = req.mahasiswa.id;

  const sql = "DELETE FROM tugas WHERE tugas_id = ? AND mahasiswa_id = ?";

  db.query(sql, [id, mahasiswa_id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Gagal menghapus tugas", error: err });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Tugas tidak ditemukan atau bukan milik Anda" });
    }
    res.json({ message: "Tugas berhasil dihapus!" });
  });
};