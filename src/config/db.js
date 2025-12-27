import mysql from "mysql2";
import dotenv from "dotenv";

dotenv.config();

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "arsisi",
  connectTimeout: 5000, 

});

db.connect((err) => {
  if (err) {
    console.error("❌ Database connection failed:", err.message);
    console.error("⚠️ Server akan tetap berjalan, tapi operasi database akan gagal");
    console.error("💡 SOLUSI: Start MySQL server (XAMPP Control Panel atau Services)");
  } else {
    console.log("✅ Connected to MySQL Database");
  }
});

db.on('error', (err) => {
  if (err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ECONNREFUSED') {
    console.error("❌ Database connection lost. Please restart MySQL server.");
  } else {
    console.error("❌ Database error:", err);
  }
});

export default db;
