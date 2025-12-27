import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  console.log("🔐 Auth Middleware - Method:", req.method);
  console.log("🔐 Auth Middleware - Path:", req.path);
  console.log("🔐 Auth Middleware - Full URL:", req.originalUrl || req.url);
  console.log("🔐 Auth Middleware - Authorization header:", req.headers.authorization ? "Present" : "Missing");

  if (req.originalUrl === "/" || req.originalUrl === "/favicon.ico") {
    console.log("ℹ️ Ignoring root path request (likely browser/health check)");
    return res.status(200).json({
      success: true,
      message: "API Server is running",
      version: "1.0.0"
    });
  }

  if (!req.headers.authorization || !req.headers.authorization.startsWith("Bearer")) {
    console.error("❌ No Authorization header or invalid format");
    console.error("❌ Request details:", {
      method: req.method,
      path: req.path,
      url: req.originalUrl || req.url,
      headers: Object.keys(req.headers)
    });
    return res.status(401).json({
      success: false,
      message: "Sesi telah berakhir, silakan login ulang"
    });
  }

  try {
    const token = req.headers.authorization.split(" ")[1];

    if (!token) {
      console.error("❌ Token is empty after split");
      return res.status(401).json({
        success: false,
        message: "Sesi telah berakhir, silakan login ulang"
      });
    }

    const possibleSecrets = [
      process.env.JWT_SECRET,
      "ar_si_si",
      "arsisi_secret_key_2024", 
    ].filter(Boolean); 

    let decoded = null;
    let lastError = null;

    for (const secret of possibleSecrets) {
      try {
        decoded = jwt.verify(token, secret);
        console.log("🔐 Token verified successfully with secret:", secret ? "Set" : "Default");
        break; 
      } catch (err) {
        lastError = err;
      }
    }

    if (!decoded) {
      console.error("❌ Token verification failed with all secrets");
      throw lastError || new Error("Token tidak valid");
    }

    console.log("🔐 Token decoded successfully");
    console.log("🔐 Decoded payload:", JSON.stringify(decoded, null, 2));

    let mahasiswaData = null;
    let mahasiswaId = null;

    if (decoded.mahasiswa && decoded.mahasiswa.id) {
      mahasiswaData = decoded.mahasiswa;
      mahasiswaId = decoded.mahasiswa.id;
    } else if (decoded.id || decoded.mahasiswa_id) {
      mahasiswaId = decoded.id || decoded.mahasiswa_id;
      mahasiswaData = {
        id: mahasiswaId,
        email: decoded.email,
        nama: decoded.nama
      };
    } else if (decoded.user && decoded.user.id) {
      mahasiswaId = decoded.user.id;
      mahasiswaData = {
        id: mahasiswaId,
        email: decoded.user.email,
        nama: decoded.user.nama
      };
    }

    if (!mahasiswaData || !mahasiswaId) {
      console.error("❌ Invalid token structure:", JSON.stringify(decoded, null, 2));
      return res.status(401).json({
        success: false,
        message: "Sesi telah berakhir, silakan login ulang"
      });
    }

    req.mahasiswa = mahasiswaData;
    console.log("✅ Auth success - mahasiswa_id:", mahasiswaId);

    next();
  } catch (error) {
    console.error("❌ Auth middleware error:", error);
    console.error("❌ Error name:", error.name);
    console.error("❌ Error message:", error.message);

    if (error.name === "TokenExpiredError") {
      console.error("❌ Token expired at:", error.expiredAt);
      return res.status(401).json({
        success: false,
        message: "Sesi telah berakhir, silakan login ulang"
      });
    } else if (error.name === "JsonWebTokenError") {
      console.error("❌ Invalid token format or signature");
      return res.status(401).json({
        success: false,
        message: "Sesi telah berakhir, silakan login ulang"
      });
    } else {
      console.error("❌ Unknown JWT error");
      return res.status(401).json({
        success: false,
        message: "Sesi telah berakhir, silakan login ulang"
      });
    }
  }
};

export default authMiddleware;