import db from "../config/db.js";

export const createMataKuliah = (req, res) => {
  const { nama_matakuliah, kode_matakuliah } = req.body;

  if (!nama_matakuliah || !kode_matakuliah) {
    return res.status(400).json({
      success: false,
      message: "Nama dan kode mata kuliah harus diisi"
    });
  }

  const sql = "INSERT INTO mata_kuliah (nama_matakuliah, kode_matakuliah) VALUES (?, ?)";

  db.query(sql, [nama_matakuliah, kode_matakuliah], (err, result) => {
    if (err) {
      console.error("❌ Error creating mata kuliah:", err);
      return res.status(500).json({
        success: false,
        message: "Gagal menyimpan mata kuliah",
        error: err.message
      });
    }
    res.status(201).json({
      success: true,
      message: "Mata kuliah berhasil dibuat!",
      id: result.insertId
    });
  });
};

export const getAllMataKuliah = (req, res) => {
  try {
    console.log('=================================');
    console.log('📚 getAllMataKuliah - REQUEST RECEIVED');

    const sql = "SELECT matakuliah_id, nama_matakuliah, kode_matakuliah FROM mata_kuliah ORDER BY nama_matakuliah ASC";
    console.log('📚 SQL Query:', sql);

    db.query(sql, (err, results) => {
      if (err) {
        console.error("❌ DB error getAllMataKuliah:", err);
        console.error("❌ DB error code:", err.code);
        console.error("❌ DB error message:", err.message);

        if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ETIMEDOUT') {
          console.warn("⚠️ Database tidak terhubung, mengembalikan empty list");
          return res.json([]);
        }

        console.warn("⚠️ Database error, mengembalikan empty list");
        return res.json([]);
      }

      console.log('✅ getAllMataKuliah - Found', results.length, 'mata kuliah');
      if (results.length > 0) {
        console.log('📚 First result:', JSON.stringify(results[0], null, 2));
      } else {
        console.warn('⚠️ No mata kuliah found in database');
      }

      console.log('📚 Sending response with', results.length, 'items');
      console.log('=================================');
      res.json(results || []);
    });
  } catch (error) {
    console.error("❌ getAllMataKuliah error:", error);
    console.error("❌ Error stack:", error.stack);
    return res.json([]);
  }
};