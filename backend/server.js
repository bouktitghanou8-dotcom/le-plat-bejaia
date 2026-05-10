const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

dotenv.config();

const app = express();
app.use(cors());
// Limite augmentée pour accepter les data URLs d'images (image_url base64).
app.use(express.json({ limit: "5mb" }));

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || "change_me_please";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "multi_restaurant",
  waitForConnections: true,
  connectionLimit: 10,
});

function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, restaurantId: user.restaurant_id || null },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

async function auth(req, res, next) {
  const raw = req.headers.authorization || "";
  if (!raw.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token manquant." });
  }
  const token = raw.slice(7);
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Token invalide." });
  }
}

async function optionalAuth(req, _res, next) {
  const raw = req.headers.authorization || "";
  if (!raw.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }
  const token = raw.slice(7);
  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch {
    req.user = null;
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Accès refusé." });
    }
    next();
  };
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, message: "API + MySQL OK" });
  } catch (error) {
    res.status(500).json({ ok: false, message: "MySQL indisponible", error: String(error.message) });
  }
});

app.post("/api/auth/register", async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Nom, email et mot de passe requis." });
  }

  const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
  if (existing.length) return res.status(409).json({ message: "Cet email existe déjà." });

  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'client')",
    [name, email, phone || null, hash]
  );

  const [rows] = await pool.query(
    "SELECT id, name, email, phone, role, restaurant_id FROM users WHERE id = ?",
    [result.insertId]
  );
  const user = rows[0];
  const token = createToken(user);
  res.status(201).json({ token, user });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "Email et mot de passe requis." });

  const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0];
  if (!user) return res.status(401).json({ message: "Identifiants invalides." });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ message: "Identifiants invalides." });

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    restaurant_id: user.restaurant_id,
  };

  const token = createToken(safeUser);
  res.json({ token, user: safeUser });
});

app.get("/api/restaurants", async (req, res) => {
  const q = (req.query.q || "").trim();
  const category = (req.query.category || "").trim();

  const params = [];
  const filters = ["r.is_active = 1"];
  if (q) {
    filters.push("(r.name LIKE ? OR r.description LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    filters.push("r.category = ?");
    params.push(category);
  }

  const sql = `
    SELECT r.*, COALESCE(AVG(rv.rating), 0) AS avg_rating, COUNT(rv.id) AS reviews_count
    FROM restaurants r
    LEFT JOIN reviews rv ON rv.restaurant_id = r.id
    WHERE ${filters.join(" AND ")}
    GROUP BY r.id
    ORDER BY avg_rating DESC, r.created_at DESC
  `;

  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

app.get("/api/restaurants/:id/menu", async (req, res) => {
  const restaurantId = Number(req.params.id);
  const [rows] = await pool.query(
    "SELECT id, restaurant_id, name, description, price, category, image_url, is_available FROM menu_items WHERE restaurant_id = ? ORDER BY id DESC",
    [restaurantId]
  );
  res.json(rows);
});

app.post("/api/orders", auth, requireRole("client"), async (req, res) => {
  const { restaurantId, items, deliveryAddress, paymentMethod } = req.body || {};
  if (!restaurantId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Commande invalide." });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let total = 0;
    for (const it of items) {
      const [menuRows] = await conn.query("SELECT id, price FROM menu_items WHERE id = ?", [it.menuItemId]);
      if (!menuRows.length) throw new Error("Article introuvable.");
      total += Number(menuRows[0].price) * Number(it.quantity || 1);
    }

    const [orderResult] = await conn.query(
      "INSERT INTO orders (client_id, restaurant_id, total_amount, status, delivery_address, payment_method) VALUES (?, ?, ?, 'pending', ?, ?)",
      [req.user.id, restaurantId, total, deliveryAddress || null, paymentMethod || "cash"]
    );

    for (const it of items) {
      const [menuRows] = await conn.query("SELECT id, price FROM menu_items WHERE id = ?", [it.menuItemId]);
      const unitPrice = Number(menuRows[0].price);
      const qty = Number(it.quantity || 1);
      await conn.query(
        "INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        [orderResult.insertId, it.menuItemId, qty, unitPrice]
      );
    }

    await conn.commit();
    res.status(201).json({ message: "Commande créée.", orderId: orderResult.insertId });
  } catch (error) {
    await conn.rollback();
    res.status(400).json({ message: error.message || "Erreur de création de commande." });
  } finally {
    conn.release();
  }
});

app.get("/api/orders/my", auth, requireRole("client"), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.id, o.total_amount, o.status, o.created_at, r.name AS restaurant_name
     FROM orders o
     JOIN restaurants r ON r.id = o.restaurant_id
     WHERE o.client_id = ?
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

app.get("/api/admin/stats", auth, requireRole("admin"), async (_req, res) => {
  const [[clients]] = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'client'");
  const [[restaurants]] = await pool.query("SELECT COUNT(*) AS count FROM restaurants");
  const [[orders]] = await pool.query("SELECT COUNT(*) AS count FROM orders");
  const [[revenue]] = await pool.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status <> 'cancelled'");
  res.json({
    clients: clients.count,
    restaurants: restaurants.count,
    orders: orders.count,
    revenue: revenue.total,
  });
});

app.get("/api/admin/users", auth, requireRole("admin"), async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT id, name, email, phone, role, restaurant_id, created_at FROM users ORDER BY created_at DESC"
  );
  res.json(rows);
});

app.patch("/api/admin/users/:id/role", auth, requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const { role, restaurantId } = req.body || {};
  if (!["admin", "restaurant", "client"].includes(role)) {
    return res.status(400).json({ message: "Rôle invalide." });
  }
  await pool.query("UPDATE users SET role = ?, restaurant_id = ? WHERE id = ?", [role, restaurantId || null, id]);
  res.json({ message: "Rôle mis à jour." });
});

app.get("/api/admin/restaurants", auth, requireRole("admin"), async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM restaurants ORDER BY created_at DESC");
  res.json(rows);
});

app.post("/api/admin/restaurants", auth, requireRole("admin"), async (req, res) => {
  const { name, category, description, delivery_fee, image_url } = req.body || {};
  if (!name) return res.status(400).json({ message: "Nom du restaurant requis." });
  const [result] = await pool.query(
    "INSERT INTO restaurants (name, category, description, delivery_fee, image_url, is_active) VALUES (?, ?, ?, ?, ?, 1)",
    [name, category || "Divers", description || null, Number(delivery_fee || 0), image_url || null]
  );
  res.status(201).json({ id: result.insertId, message: "Restaurant créé." });
});

app.patch("/api/admin/restaurants/:id", auth, requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const { name, category, description, delivery_fee, image_url, is_active } = req.body || {};
  await pool.query(
    "UPDATE restaurants SET name = ?, category = ?, description = ?, delivery_fee = ?, image_url = ?, is_active = ? WHERE id = ?",
    [name, category, description, Number(delivery_fee || 0), image_url || null, Number(Boolean(is_active)), id]
  );
  res.json({ message: "Restaurant mis à jour." });
});

app.post("/api/admin/menu-items", auth, requireRole("admin"), async (_req, res) => {
  return res.status(403).json({ message: "Seul le restaurateur peut ajouter des plats." });
});

app.post("/api/admin/users", auth, requireRole("admin"), async (req, res) => {
  const { name, email, phone, password, role, restaurantId } = req.body || {};
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: "Données utilisateur incomplètes." });
  }
  if (!["admin", "restaurateur", "client"].includes(role)) {
    return res.status(400).json({ message: "Rôle invalide." });
  }
  if (role === "restaurateur" && !restaurantId) {
    return res.status(400).json({ message: "restaurantId requis pour un restaurateur." });
  }

  const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
  if (existing.length) return res.status(409).json({ message: "Cet email existe déjà." });

  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    "INSERT INTO users (name, email, phone, password_hash, role, restaurant_id) VALUES (?, ?, ?, ?, ?, ?)",
    [name, email, phone || null, hash, role, role === "restaurateur" ? (restaurantId || null) : null]
  );
  res.status(201).json({ id: result.insertId, message: "Utilisateur créé." });
});

app.get("/api/restaurant/me", auth, requireRole("restaurateur"), async (req, res) => {
  const restaurantId = Number(req.user.restaurantId || 0);
  if (!restaurantId) return res.status(400).json({ message: "Aucun restaurant lié à ce compte." });
  const [rows] = await pool.query("SELECT * FROM restaurants WHERE id = ?", [restaurantId]);
  if (!rows.length) return res.status(404).json({ message: "Restaurant introuvable." });
  res.json(rows[0]);
});

app.get("/api/restaurant/menu-items", auth, requireRole("restaurateur"), async (req, res) => {
  const restaurantId = Number(req.user.restaurantId || 0);
  const [rows] = await pool.query(
    "SELECT id, restaurant_id, name, description, price, category, image_url, is_available, created_at FROM menu_items WHERE restaurant_id = ? ORDER BY created_at DESC",
    [restaurantId]
  );
  res.json(rows);
});

app.post("/api/restaurant/menu-items", auth, requireRole("restaurateur"), async (req, res) => {
  const restaurantId = Number(req.user.restaurantId || 0);
  const { name, description, price, category, image_url } = req.body || {};
  if (!restaurantId) return res.status(400).json({ message: "Aucun restaurant lié à ce compte." });
  if (!name || !price) return res.status(400).json({ message: "Nom et prix requis." });

  const [result] = await pool.query(
    "INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?, 1)",
    [restaurantId, name, description || null, Number(price), category || "Plat", image_url || null]
  );
  res.status(201).json({ id: result.insertId, message: "Article ajouté au menu." });
});

app.patch("/api/restaurant/menu-items/:id", auth, requireRole("restaurateur"), async (req, res) => {
  const restaurantId = Number(req.user.restaurantId || 0);
  const id = Number(req.params.id);
  const { name, description, price, category, image_url, is_available } = req.body || {};

  const [[item]] = await pool.query("SELECT restaurant_id FROM menu_items WHERE id = ?", [id]);
  if (!item || Number(item.restaurant_id) !== restaurantId) {
    return res.status(403).json({ message: "Modification non autorisée." });
  }

  await pool.query(
    "UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_available = ? WHERE id = ?",
    [name, description || null, Number(price || 0), category || "Plat", image_url || null, Number(Boolean(is_available)), id]
  );
  res.json({ message: "Article menu mis à jour." });
});

app.get("/api/restaurant/orders", auth, requireRole("restaurateur"), async (req, res) => {
  const restaurantId = Number(req.user.restaurantId || 0);
  const [rows] = await pool.query(
    `SELECT o.id, o.total_amount, o.status, o.delivery_address, o.payment_method, o.created_at,
            u.name AS client_name, u.phone AS client_phone
     FROM orders o
     JOIN users u ON u.id = o.client_id
     WHERE o.restaurant_id = ?
     ORDER BY o.created_at DESC`,
    [restaurantId]
  );
  res.json(rows);
});

app.patch("/api/admin/orders/:id/status", auth, requireRole("admin", "restaurateur"), async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ["pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"];
  if (!allowed.includes(status)) return res.status(400).json({ message: "Statut invalide." });

  if (status === "cancelled") {
    const [[current]] = await pool.query("SELECT status FROM orders WHERE id = ?", [id]);
    if (!current) return res.status(404).json({ message: "Commande introuvable." });
    if (current.status === "delivered" || current.status === "on_the_way") {
      return res.status(409).json({
        message: "Impossible d'annuler : la commande est déjà en livraison ou livrée.",
      });
    }
  }

  if (req.user?.role === "restaurant") {
    const [[order]] = await pool.query("SELECT restaurant_id FROM orders WHERE id = ?", [id]);
    if (!order || Number(order.restaurant_id) !== Number(req.user.restaurantId)) {
      return res.status(403).json({ message: "Vous ne pouvez pas modifier cette commande." });
    }
  }

  await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
  res.json({ message: "Statut commande mis à jour." });
});

app.get("/api/admin/orders", auth, requireRole("admin"), async (req, res) => {
  let sql = `
    SELECT o.id, o.client_id, o.restaurant_id, o.total_amount, o.status, o.created_at,
           u.name AS client_name, r.name AS restaurant_name
    FROM orders o
    JOIN users u ON u.id = o.client_id
    JOIN restaurants r ON r.id = o.restaurant_id
  `;
  const params = [];
  sql += " ORDER BY o.created_at DESC ";
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Erreur interne serveur." });
});

app.listen(PORT, () => {
  console.log(`API backend démarrée sur http://localhost:${PORT}`);
});
