const jwt = require("jsonwebtoken");

const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// Verifies the "Authorization: Bearer <token>" header on protected routes.
// On success, req.user = { id, name, email, role, hospital_id, hospital_name, logo_url, theme_color }.
exports.authRequired = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Not logged in - please sign in" });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: "Session expired - please sign in again" });
  }
};

// Use AFTER authRequired on routes only Admins or Super Admins may touch.
exports.adminOnly = (req, res, next) => {
  const role = req.user?.role;
  if (role !== "Admin" && role !== "Super Admin") {
    return res.status(403).json({ message: "Only Admins can do this" });
  }
  next();
};

exports.requireTenantScope = (req, res, next) => {
  if (req.user?.role === "Super Admin") return next();
  if (!req.user?.hospital_id) {
    return res.status(403).json({ message: "This account is not assigned to a hospital" });
  }
  next();
};

exports.signToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      hospital_id: user.hospital_id ?? null,
      hospital_name: user.hospital_name || null,
      logo_url: user.logo_url || null,
      theme_color: user.theme_color || null,
    },
    SECRET,
    { expiresIn: "12h" }
  );
