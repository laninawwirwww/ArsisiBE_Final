import db from "../config/db.js";
import path from "path";

const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const uploadAttachments = (req, res) => {
    try {
        const { id: dokumen_id } = req.params;
        const mahasiswa_id = req.mahasiswa.id;
        const files = req.files;

        console.log("=== UPLOAD ATTACHMENTS ===");
        console.log("Dokumen ID:", dokumen_id);
        console.log("Files:", files?.length || 0);
        console.log("Body:", req.body);

        if (!files || files.length === 0) {
            return res.status(400).json({ success: false, message: "Tidak ada file yang di-upload" });
        }

        const verifySql = "SELECT mahasiswa_id FROM dokumen_akademik WHERE dokumen_id = ?";
        db.query(verifySql, [dokumen_id], (err, results) => {
            if (err || results.length === 0) {
                return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan" });
            }

            if (results[0].mahasiswa_id !== mahasiswa_id) {
                return res.status(403).json({ success: false, message: "Tidak memiliki akses" });
            }

            let descriptions = [];
            try {
                descriptions = req.body.descriptions ? JSON.parse(req.body.descriptions) : [];
                console.log("Parsed descriptions:", descriptions);
            } catch (e) {
                console.error("Error parsing descriptions:", e);
                descriptions = [];
            }

            console.log("Starting to insert", files.length, "attachments...");
            const insertPromises = files.map((file, index) => {
                return new Promise((resolve, reject) => {
                    const sql = `INSERT INTO dokumen_akademik_attachment 
                       (dokumen_id, file_name, file_size, file_path, description) 
                       VALUES (?, ?, ?, ?, ?)`;

                    const values = [
                        dokumen_id,
                        file.originalname,
                        formatFileSize(file.size),
                        file.path,
                        descriptions[index] || ""
                    ];

                    console.log("Inserting attachment:", values);

                    db.query(sql, values, (err, result) => {
                        if (err) {
                            console.error("Error inserting attachment:", err);
                            reject(err);
                        } else {
                            console.log("Attachment inserted successfully, ID:", result.insertId);
                            resolve({
                                attachment_id: result.insertId,
                                dokumen_id: dokumen_id,
                                file_name: file.originalname,
                                file_size: formatFileSize(file.size),
                                file_path: file.path,
                                description: descriptions[index] || "",
                                created_at: new Date().toISOString()
                            });
                        }
                    });
                });
            });

            Promise.all(insertPromises)
                .then((attachments) => {
                    console.log("All attachments inserted successfully!");
                    res.status(201).json({
                        success: true,
                        message: `${files.length} lampiran berhasil di-upload!`,
                        data: attachments
                    });
                })
                .catch((error) => {
                    console.error("Error inserting attachments:", error);
                    res.status(500).json({ success: false, message: "Gagal menyimpan lampiran", error: error.message });
                });
        });
    } catch (error) {
        console.error("CATCH ERROR UPLOAD ATTACHMENTS:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

export const getAttachments = (req, res) => {
    const { id: dokumen_id } = req.params;
    const mahasiswa_id = req.mahasiswa.id;

    const verifySql = "SELECT mahasiswa_id FROM dokumen_akademik WHERE dokumen_id = ?";
    db.query(verifySql, [dokumen_id], (err, results) => {
        if (err || results.length === 0) {
            return res.status(404).json({ success: false, message: "Dokumen tidak ditemukan" });
        }

        if (results[0].mahasiswa_id !== mahasiswa_id) {
            return res.status(403).json({ success: false, message: "Tidak memiliki akses" });
        }

        const sql = "SELECT * FROM dokumen_akademik_attachment WHERE dokumen_id = ? ORDER BY created_at DESC";
        db.query(sql, [dokumen_id], (err, attachments) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Gagal mengambil lampiran", error: err });
            }
            res.json({ success: true, data: attachments });
        });
    });
};

export const deleteAttachment = (req, res) => {
    const { attachmentId } = req.params;
    const mahasiswa_id = req.mahasiswa.id;

    const findSql = `SELECT a.file_path, d.mahasiswa_id 
                   FROM dokumen_akademik_attachment a
                   JOIN dokumen_akademik d ON a.dokumen_id = d.dokumen_id
                   WHERE a.attachment_id = ?`;

    db.query(findSql, [attachmentId], (err, results) => {
        if (err || results.length === 0) {
            return res.status(404).json({ success: false, message: "Lampiran tidak ditemukan" });
        }

        if (results[0].mahasiswa_id !== mahasiswa_id) {
            return res.status(403).json({ success: false, message: "Tidak memiliki akses" });
        }

        const deleteSql = "DELETE FROM dokumen_akademik_attachment WHERE attachment_id = ?";
        db.query(deleteSql, [attachmentId], (err) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Gagal menghapus lampiran", error: err });
            }
            res.json({ success: true, message: "Lampiran berhasil dihapus!" });
        });
    });
};
